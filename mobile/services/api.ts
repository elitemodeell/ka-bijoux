import { mobileApiPrefix, mobileApiBase } from "@/lib/distribution";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeNativeProductMedia } from "@/lib/product-media-policy";
import { trace } from "@/lib/performance-trace";
import { loadRevalidatedHome } from "../../shared/revalidated-home-cache.cjs";
import { clearPrivateCatalog } from '@/lib/private-catalog-cache';
import axios from "axios";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import * as Application from "expo-application";
import { Platform } from "react-native";
import { getSupabaseClientIfConfigured } from "@/lib/supabase";
import { logAuthFailure } from "@/lib/authDiagnostics";
import { requestAgeStatus } from "@/lib/age-status-request";

const BASE_URL = mobileApiBase(process.env.EXPO_PUBLIC_API_URL,process.env.EXPO_PUBLIC_KA_ENVIRONMENT??Constants.expoConfig?.extra?.environment,__DEV__);
export const MOBILE_API_PREFIX = mobileApiPrefix(Platform.OS);
let reviewedCatalogRequested = false;
// In-memory request preference only. The backend checks identity and evidence.
export function requestReviewedAppStoreCatalog(enabled: boolean) { reviewedCatalogRequested = enabled; if (!enabled) clearPrivateCatalog(); }

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    "x-ka-platform": Platform.OS === "ios" ? "IOS" : "ANDROID",
    "x-ka-app-version": Constants.expoConfig?.version ?? "unknown",
    ...(Platform.OS === "android" && Application.nativeBuildVersion ? { "x-ka-android-version-code": Application.nativeBuildVersion } : {}),
  },
});

const ACCESS_TOKEN_KEY = "ka-token";
const REFRESH_TOKEN_KEY = "ka-refresh-token";
const CUSTOMER_KEY = "ka-customer";
export const AUTH_MODE_KEY = "ka-auth-mode";
export type AuthMode = "backend" | "supabase";
let sessionInvalidatedHandler: (() => void) | undefined;

export function setAuthSessionInvalidatedHandler(handler: () => void) {
  sessionInvalidatedHandler = handler;
}

async function persistSession(data: {
  accessToken?: string;
  token: string;
  refreshToken: string;
  customer?: unknown;
  authMode?: AuthMode;
}) {
  const accessToken = data.accessToken ?? data.token;
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, data.refreshToken);
  if (data.customer) await SecureStore.setItemAsync(CUSTOMER_KEY, JSON.stringify(data.customer));
  if (data.authMode) await SecureStore.setItemAsync(AUTH_MODE_KEY, data.authMode);
}

export async function clearStoredAuthSession() {
  requestReviewedAppStoreCatalog(false);
  const authMode = await SecureStore.getItemAsync(AUTH_MODE_KEY);
  if (authMode === "supabase") {
    await getSupabaseClientIfConfigured()?.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.deleteItemAsync(CUSTOMER_KEY),
    SecureStore.deleteItemAsync(AUTH_MODE_KEY),
  ]);
  sessionInvalidatedHandler?.();
}

let refreshRequest: Promise<string> | null = null;

async function refreshAccessToken() {
  if (refreshRequest) return refreshRequest;
  refreshRequest = (async () => {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    if (!refreshToken) throw new Error("Refresh token ausente");
    const authMode = await SecureStore.getItemAsync(AUTH_MODE_KEY);
    if (authMode === "supabase") {
      const supabase = getSupabaseClientIfConfigured();
      if (!supabase) throw new Error("Cliente Supabase ausente");
      const result = await supabase.auth.refreshSession({ refresh_token: refreshToken });
      if (result.error || !result.data.session) throw new Error("Sessão Supabase expirada");
      await persistSession({
        token: result.data.session.access_token,
        refreshToken: result.data.session.refresh_token,
        authMode: "supabase",
      });
      return result.data.session.access_token;
    }
    const response = await axios.post(
      `${BASE_URL}/api/auth/refresh`,
      { refreshToken },
      {
        timeout: 30000,
        headers: {
          "Content-Type": "application/json",
          "x-ka-platform": Platform.OS === "ios" ? "IOS" : "ANDROID",
          "x-ka-app-version": Constants.expoConfig?.version ?? "unknown",
        },
      },
    );
    await persistSession(response.data.data);
    return response.data.data.accessToken ?? response.data.data.token;
  })().finally(() => {
    refreshRequest = null;
  });
  return refreshRequest;
}

// Interceptor: adicionar token automaticamente
api.interceptors.request.use(async (config) => {
  requestStarted.set(config,performance.now());
  const method = config.method?.toLowerCase() ?? "get";
  const path = config.url ?? "";
  const isPublicCatalogRead = method === "get" && [
    `${MOBILE_API_PREFIX}/home`,
    `${MOBILE_API_PREFIX}/products`,
    `${MOBILE_API_PREFIX}/categories`,
    `${MOBILE_API_PREFIX}/stories`,
    `${MOBILE_API_PREFIX}/presentation`,
  ].some((prefix) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`));
  const publicHome = path === `${MOBILE_API_PREFIX}/home` || path === `${MOBILE_API_PREFIX}/presentation`;
  if (publicHome) { config.headers.delete('Authorization'); config.headers.delete('x-ka-reviewed-catalog'); return config; }
  if (isPublicCatalogRead && !reviewedCatalogRequested) return config;

  try {
    const token = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
    if (token && reviewedCatalogRequested && path.startsWith(`${MOBILE_API_PREFIX}/`)) config.headers["x-ka-reviewed-catalog"] = "reviewed-v1";
  } catch {}
  return config;
});

// Interceptor: tratar erros globais
const requestStarted = new WeakMap<object,number>();
function traceRequest(config:object|undefined,url:string|undefined,status?:number){const at=config&&requestStarted.get(config);if(at===undefined||!url)return;const path=url.split('?')[0];if(/\/home$|\/categories$|\/presentation$|\/products(?:\/[^/]+)?$/.test(path))trace('http.'+path.replace(/\/products\/[^/]+$/,'/products/:id'),performance.now()-at,status);}
api.interceptors.response.use(
  (response) => {traceRequest(response.config,response.config.url,response.status);return response;},
  async (error) => {
    traceRequest(error.config,error.config?.url,error.response?.status);
    const original = error.config as (typeof error.config & { _kaRetried?: boolean }) | undefined;
    const isAuthBootstrap =
      typeof original?.url === "string" &&
      ["/api/auth/login", "/api/auth/register", "/api/auth/refresh", "/api/auth/google/complete", "/api/auth/apple/complete"].some((path) =>
        original.url?.includes(path),
      );

    if (error.response?.status === 401 && original && !original._kaRetried && !isAuthBootstrap) {
      original._kaRetried = true;
      try {
        const accessToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api.request(original);
      } catch (refreshError) {
        logAuthFailure("session", "refresh", refreshError);
        await clearStoredAuthSession();
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) => api.post("/api/auth/login", { email, password }),

  register: (data: { name: string; email: string; phone?: string; password: string; acceptedTerms: boolean }) =>
    api.post("/api/auth/register", data),

  forgotPassword: (email: string) =>
    api.post("/api/auth/forgot-password", { email }),

  resetPassword: (email: string, code: string, newPassword: string) =>
    api.post("/api/auth/reset-password", { email, code, newPassword }),

  logout: () => api.post("/api/auth/logout"),
  logoutAll: () => api.post("/api/auth/logout-all"),
};

export { persistSession };

export const ageVerificationApi = {
  start: (signal?: AbortSignal) => api.post("/api/age-verification/start", { client: Platform.OS === "android" ? "android" : "ios" }, { signal }),
  platformChallenge: (signal?: AbortSignal) => api.post(`${MOBILE_API_PREFIX}/age/challenge`, {}, { signal }),
  platformComplete: (body: { id: string; challenge: string; claim: import("@/lib/platform-age-signal").NativeAgeSignal; integrityToken?: string; keyId?: string; attestation?: string }, signal?: AbortSignal) => api.post(`${MOBILE_API_PREFIX}/age/complete`, body, { signal }),
  // Authenticated request; deliberately outside public catalogue exemptions.
  status: (signal?: AbortSignal) => requestAgeStatus(
    () => api.get("/api/age-verification/status", { signal }),
    async () => Boolean(await SecureStore.getItemAsync(ACCESS_TOKEN_KEY)),
    () => api.get("/api/customers/me", { signal }),
  ),
};

// ─── Products ─────────────────────────────────────────────────────────────────

export const productsApi = {
  list: (params?: Record<string, string | number | boolean>, signal?: AbortSignal) =>
    api.get(`${MOBILE_API_PREFIX}/products`, { params: { withImage: true, ...params }, signal }),

  getById: (id: string, signal?: AbortSignal) =>
    api.get(`${MOBILE_API_PREFIX}/products/${id}`, { signal }),

  search: (query: string, params?: Record<string, string | number | boolean>, signal?: AbortSignal) =>
    api.get(`${MOBILE_API_PREFIX}/products`, { params: { withImage: true, q: query, ...params }, signal }),
};

// ─── Categories ───────────────────────────────────────────────────────────────

export const categoriesApi = {
  list: () => api.get(`${MOBILE_API_PREFIX}/categories`),
};

// ─── Cart ─────────────────────────────────────────────────────────────────────

export const cartApi = {
  get: () => api.get(`${MOBILE_API_PREFIX}/cart`),

  addItem: (productId: string, quantity: number, variationId?: string, mode: "INCREMENT" | "SET" = "INCREMENT", selectedPhotoUrl?: string) =>
    api.post(`${MOBILE_API_PREFIX}/cart`, { productId, quantity, variationId, mode, selectedPhotoUrl }),

  previewDirect: (selection: DirectSelection) =>
    api.post(`${MOBILE_API_PREFIX}/cart`, { ...selection, mode: "DIRECT" }),

  updateItem: (itemId: string, quantity: number) =>
    api.patch(`${MOBILE_API_PREFIX}/cart/${itemId}`, { quantity }),

  removeItem: (itemId: string) =>
    api.delete(`${MOBILE_API_PREFIX}/cart/${itemId}`),

  clear: () => api.delete(`${MOBILE_API_PREFIX}/cart`),
};

// ─── Shipping ─────────────────────────────────────────────────────────────────

export const shippingApi = {
  configuration: () => api.get<{ data: { storePickupEnabled: boolean; mototaxiEnabled: boolean; mototaxiPrice: number; storeAddress: string; pickupInstructions: string; nationalConfigured: boolean } }>("/api/shipping/options"),
  estimate: (zipCode: string, selection: DirectSelection) =>
    api.post(`${MOBILE_API_PREFIX}/shipping/estimate`, { zipCode, selection }),
  calculate: (zipCode: string, addressId?: string, directSelection?: DirectSelection, shippingType?: "RETIRADA" | "MOTOTAXI" | "CORREIOS") =>
    api.post(`${MOBILE_API_PREFIX}/shipping/calculate`, { zipCode, addressId, directSelection, shippingType }),
};

export interface DirectSelection {
  productId: string;
  variationId?: string;
  selectedPhotoUrl?: string;
  quantity: number;
}
// ─── Orders ───────────────────────────────────────────────────────────────────

export interface CreateOrderInput {
  paymentProvider?: "ASAAS" | "MERCADO_PAGO";
  directSelection?: DirectSelection;
  addressId?: string;
  shippingType: "CORREIOS" | "MOTOTAXI" | "RETIRADA";
  shippingOptionId?: string;
  couponCode?: string;
  notes?: string;
  idempotencyKey: string;
  paymentMethod: "PIX" | "CREDIT_CARD" | "BOLETO";
  installmentCount: number;
}

export const ordersApi = {
  create: (data: CreateOrderInput) => api.post(`${MOBILE_API_PREFIX}/orders`, data),

  list: (signal?: AbortSignal) => api.get(`${MOBILE_API_PREFIX}/orders`, { signal, headers: { "Cache-Control": "no-cache" } }),

  getById: (id: string) => api.get(`${MOBILE_API_PREFIX}/orders/${id}`),
};

export interface PaymentMethodOption {
  method: "PIX" | "CREDIT_CARD" | "BOLETO";
  label: string;
  maxInstallments: number;
  installments: number[];
}

export const paymentsApi = {
  methods: (provider: "ASAAS" | "MERCADO_PAGO" = "ASAAS") =>
    api.get<{ data: { methods: PaymentMethodOption[]; providers?: ("ASAAS" | "MERCADO_PAGO")[] } }>(
      `${MOBILE_API_PREFIX}/payments/methods?provider=${provider}`
    ),
};

// ─── Customer Profile ─────────────────────────────────────────────────────────

export const customerApi = {
  getMe: () => api.get("/api/customers/me"),
  updateMe: (data: { name?: string; phone?: string | null; cpf?: string }) =>
    api.patch("/api/customers/me", data),
  getAvatar: () => api.get("/api/customers/me/avatar"),
  uploadAvatar: (uri: string) => {
    const form = new FormData();
    form.append("file", { uri, name: "profile.webp", type: "image/webp" } as unknown as Blob);
    return api.post("/api/customers/me/avatar", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  removeAvatar: () => api.delete("/api/customers/me/avatar"),
};

// ─── Notifications ────────────────────────────────────────────────────────────

export const notificationsApi = {
  savePushToken: (token: string) =>
    api.post("/api/customers/me/push-token", { token }, { timeout: 5000 }),
  removePushToken: (token: string) =>
    api.delete("/api/customers/me/push-token", { data: { token }, timeout: 5000 }),
  list: () => api.get(`${MOBILE_API_PREFIX}/notifications`),
  markRead: (id: string) => api.patch(`${MOBILE_API_PREFIX}/notifications/${id}`),
  markAllRead: () => api.patch(`${MOBILE_API_PREFIX}/notifications`),
};

// ─── Reviews ──────────────────────────────────────────────────────────────────

export const reviewsApi = {
  list: (productId: string) => api.get(`${MOBILE_API_PREFIX}/products/${productId}/reviews`),
  create: (productId: string, rating: number, comment?: string) =>
    api.post(`${MOBILE_API_PREFIX}/products/${productId}/reviews`, { rating, comment }),
};

// ─── Stories ──────────────────────────────────────────────────────────────────

export const storiesApi = {
  list: () => api.get(`${MOBILE_API_PREFIX}/stories`),
};

export const instagramStoriesApi = {
  getActive: () => api.get<{ data?: { url?: string; source?: string } }>("/api/instagram/stories", { timeout: 9000 }),
};

export const homeApi = {
  initial: (signal?: AbortSignal) => api.get(`${MOBILE_API_PREFIX}/home`, { signal, params: { phase: 'initial' }, headers: { 'x-ka-home-editorial-order': 'v2' } }),
  get: (signal?: AbortSignal) => Platform.OS !== 'ios'
    ? api.get(`${MOBILE_API_PREFIX}/home`, { signal, headers: { 'x-ka-home-editorial-order': 'v2' } })
    : loadRevalidatedHome({signal,
      read:()=>AsyncStorage.getItem('ka-app-store-home-fresh-v1'),write:(value:string)=>AsyncStorage.setItem('ka-app-store-home-fresh-v1',value),
      validate:(body:any)=>{const p=body?.data;return p?.schemaVersion===2&&p?.catalogCacheContract==='app-store-fresh-v1'&&p?.catalogPhase==='catalogue'&&Array.isArray(p.sections)&&Array.isArray(p.categories)&&p.categories.every((c:any)=>c.slug!=='sex-shop')&&p.sections.every((s:any)=>Array.isArray(s.products)&&s.products.every((v:any)=>Array.isArray(v.images)&&v.images.every((i:any)=>safeNativeProductMedia(i.url))));},
      request:(etag?:string)=>api.get(`${MOBILE_API_PREFIX}/home`,{signal,params:{phase:'catalogue'},headers:{'x-ka-home-editorial-order':'v2',...(etag?{'If-None-Match':etag}:{})},validateStatus:s=>s===200||s===304}),
    }),
  presentation: (signal?:AbortSignal)=>api.get(`${MOBILE_API_PREFIX}/presentation`,{signal}),
  social: (signal?:AbortSignal)=>api.get(`${MOBILE_API_PREFIX}/home`,{signal,params:{phase:'social'},headers:{'x-ka-home-editorial-order':'v2'}}),
};

export const storeLikesApi = {
  get: () => api.get("/api/store-likes"),
  set: (liked: boolean) => api.post("/api/store-likes", { liked }),
};

export const favoritesApi = {
  list: () => api.get(`${MOBILE_API_PREFIX}/favorites`),
  create: (productId: string) => api.post(`${MOBILE_API_PREFIX}/favorites`, { productId }),
  remove: (favoriteId: string) => api.delete(`${MOBILE_API_PREFIX}/favorites/${favoriteId}`),
};

// ─── Addresses ────────────────────────────────────────────────────────────────

export const addressesApi = {
  list: () => api.get("/api/customers/me/addresses"),

  create: (data: Record<string, string | boolean | undefined>) =>
    api.post("/api/customers/me/addresses", data),

  update: (id: string, data: Record<string, string | boolean | undefined>) =>
    api.patch(`/api/customers/me/addresses/${id}`, data),

  lookupPostalCode: (zipCode: string) =>
    api.get(`${MOBILE_API_PREFIX}/addresses/cep/${zipCode.replace(/\D/g, "")}`),

  reverseGeocode: (latitude: number, longitude: number) =>
    api.get(`${MOBILE_API_PREFIX}/addresses/reverse-geocode`, { params: { latitude, longitude } }),

  setDefault: (id: string) =>
    api.patch(`/api/customers/me/addresses/${id}/default`),

  delete: (id: string) =>
    api.delete(`/api/customers/me/addresses/${id}`),
};
