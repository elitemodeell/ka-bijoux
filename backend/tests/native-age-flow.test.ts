import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { createRequire } from "node:module";
import { authEntryRoute, authReturnPath } from "../../mobile/lib/auth-return";
import { requestAgeStatus, logAgeFailure } from "../../mobile/lib/age-status-request";
import * as assurance from "../../mobile/lib/age-assurance";
import * as verifier from "../../mobile/lib/didit-verification";

describe("native age session recovery", () => {
  it.each(["backend", "supabase"])("runs the actual Axios bearer/401/refresh interceptors in %s mode without network access", async authMode => {
    const local = createRequire(resolve(__dirname, "../../mobile/package.json"));
    const axios = local("axios");
    const storage = new Map<string, string>([["ka-token", "expired"], ["ka-refresh-token", "refresh"], ["ka-auth-mode", authMode]]);
    const calls: { url: string; bearer: string }[] = [];
    const adapter = async (config: any) => {
      const bearer = config.headers.Authorization;
      calls.push({ url: config.url, bearer });
      const response = (data: unknown, status = 200) => ({ data, status, statusText: "test", headers: {}, config });
      if (config.url.endsWith("/api/auth/refresh")) return response({ data: { token: "renewed", refreshToken: "refresh-2" } });
      if (config.url === "/api/customers/me" && bearer !== "Bearer renewed") throw new axios.AxiosError("expired", "ERR_BAD_REQUEST", config, {}, response({}, 401));
      if (config.url === "/api/customers/me") return response({ data: { id: "account-a" } });
      if (config.url === "/api/age-verification/status") return response({ data: { authenticated: bearer === "Bearer renewed", state: bearer === "Bearer renewed" ? "VERIFIED" : "UNVERIFIED", available: false } });
      throw Error("Unexpected request");
    };
    const transport = axios.create({ adapter });
    const dependencies: Record<string, any> = {
      '@/lib/private-catalog-cache': { clearPrivateCatalog() {} },
      axios: { create: (config: any) => axios.create({ ...config, adapter }), post: transport.post.bind(transport) },
      "@/lib/distribution": { mobileApiPrefix: () => "/api/app-store", mobileApiBase: () => "https://kabijoux.com.br" },
      "@react-native-async-storage/async-storage": {}, "@/lib/product-media-policy": {}, "@/lib/performance-trace": { trace() {} }, "../../shared/revalidated-home-cache.cjs": {},
      "expo-secure-store": { getItemAsync: async (key: string) => storage.get(key), setItemAsync: async (key: string, value: string) => { storage.set(key, value); }, deleteItemAsync: async (key: string) => { storage.delete(key); } },
      "expo-constants": { expoConfig: { version: "1.1.4" } }, "react-native": { Platform: { OS: "ios" } }, "@/lib/supabase": { getSupabaseClientIfConfigured: () => ({ auth: { refreshSession: async () => ({ data: { session: { access_token: "renewed", refresh_token: "refresh-2" } } }) } }) }, "@/lib/authDiagnostics": { logAuthFailure() {} }, "@/lib/age-status-request": { requestAgeStatus },
    };
    const mod = { exports: {} as any }, source = readFileSync(resolve(__dirname, "../../mobile/services/api.ts"), "utf8");
    runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, { module: mod, exports: mod.exports, require: (name: string) => { if (!(name in dependencies)) throw Error(name); return dependencies[name]; }, process: { env: {} }, __DEV__: false, performance });
    const result = await mod.exports.ageVerificationApi.status();
    expect(result.data.data).toMatchObject({ authenticated: true, state: "VERIFIED" });
    expect(calls.map(row => row.url)).toEqual(["/api/age-verification/status", "/api/customers/me", ...(authMode === "backend" ? ["https://kabijoux.com.br/api/auth/refresh"] : []), "/api/customers/me", "/api/age-verification/status"]);
    expect(calls[0].bearer).toBe("Bearer expired"); expect(calls.at(-1)?.bearer).toBe("Bearer renewed");
    expect(storage.get("ka-token")).toBe("renewed");
  });
  it("renews an expired bearer through the existing authenticated profile before retrying status", async () => {
    const read = vi.fn().mockResolvedValueOnce({ data: { data: { authenticated: false } } }).mockResolvedValueOnce({ data: { data: { authenticated: true, state: "VERIFIED" } } });
    const reconcile = vi.fn().mockResolvedValue({});
    expect((await requestAgeStatus(read, async () => true, reconcile)).data?.data).toMatchObject({ authenticated: true, state: "VERIFIED" });
    expect(reconcile).toHaveBeenCalledOnce(); expect(read).toHaveBeenCalledTimes(2);
  });
  it("does not probe a profile for an anonymous request", async () => {
    const read = vi.fn().mockResolvedValue({ data: { data: { authenticated: false } } });
    const reconcile = vi.fn();
    await requestAgeStatus(read, async () => false, reconcile);
    expect(read).toHaveBeenCalledOnce(); expect(reconcile).not.toHaveBeenCalled();
  });
  it("keeps a failed renewal closed without a status retry loop", async () => {
    const read = vi.fn().mockResolvedValue({ data: { data: { authenticated: false } } });
    await expect(requestAgeStatus(read, async () => true, async () => { throw Error("session revoked"); })).rejects.toThrow("session revoked");
    expect(read).toHaveBeenCalledOnce();
  });
  it("does not renew a valid authenticated status", async () => {
    const reconcile = vi.fn();
    await requestAgeStatus(async () => ({ data: { data: { authenticated: true } } }), async () => true, reconcile);
    expect(reconcile).not.toHaveBeenCalled();
  });
});

describe("age authentication return and actions", () => {
  it.each([undefined, "https://evil.test", "//evil.test", "/categoria/sex-shop", ["/acesso-18"], "/acesso-18?allowed=true"])("rejects unapproved return targets %j", value => expect(authReturnPath(value)).toBe("/(tabs)"));
  it("preserves only the safe internal age destination through entry, login and registration", () => {
    for (const path of ["/(auth)/entrada", "/(auth)/login", "/(auth)/cadastro"] as const) expect(authEntryRoute(path, "/acesso-18")).toEqual({ pathname: path, params: { returnTo: "/acesso-18" } });
  });
  it.each(["VERIFIED", "REVOKED", "UNDERAGE"])("does not request new personal evidence for %s", state => {
    const status = assurance.normalizeServerAgeStatus({ authenticated: true, state, available: true, allowed: true });
    expect(assurance.needsAgeVerification(status)).toBe(false);
    expect(assurance.agePrimaryAction(status, false).kind).toBe("store");
    expect(status).not.toHaveProperty("allowed");
  });
  it.each(["UNVERIFIED", "EXPIRED", "INCONCLUSIVE"])("offers safe retry, never an access grant, for %s", state => {
    const status = assurance.normalizeServerAgeStatus({ authenticated: true, state, available: false });
    expect(assurance.needsAgeVerification(status)).toBe(true);
    expect(assurance.agePrimaryAction(status, true)).toEqual({ kind: "check", label: "Tentar novamente" });
  });
  it("records only fixed diagnostic fields", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    logAgeFailure("AGE_STATUS_FAILED", 503);
    expect(warn).toHaveBeenCalledWith("[age-diagnostic]", { code: "AGE_STATUS_FAILED", httpStatus: 503 });
  });
});

// Execute the actual lifecycle hook with deterministic React/native boundaries.
// No customer records, live provider sessions, native runtime or database writes.
function hookHarness() {
  let cursor = 0, focus: () => () => void, foreground: (state: string) => void;
  const slots: any[] = [];
  const store = { customer: { id: "account-a" } as { id: string } | null, token: "session-a" as string | null, isLoading: false };
  const useAuthStore = Object.assign((select: any) => select(store), { getState: () => store });
  const request = vi.fn(), start = vi.fn(), browser = vi.fn().mockResolvedValue({ type: "success", url: "com.kabijoux.app://acesso-18?status=Approved" }), diagnostic = vi.fn();
  const react = {
    useState(value: any) { const i = cursor++; if (!(i in slots)) slots[i] = value; return [slots[i], (next: any) => { slots[i] = typeof next === "function" ? next(slots[i]) : next; }]; },
    useRef(value: any) { const i = cursor++; if (!(i in slots)) slots[i] = { current: value }; return slots[i]; },
    useCallback: (value: any) => value,
  };
  const dependencies: Record<string, any> = { react, "react-native": { AppState: { addEventListener: (_: string, fn: any) => { foreground = fn; return { remove() {} }; } } }, "expo-router": { useFocusEffect: (fn: any) => { focus = fn; } }, "expo-web-browser": { openAuthSessionAsync: browser }, "@/lib/didit-verification": verifier, "@/stores/authStore": { useAuthStore }, "@/services/api": { ageVerificationApi: { status: request, start } }, "@/lib/age-assurance": assurance, "@/lib/age-status-request": { logAgeFailure: diagnostic } };
  const mod = { exports: {} as any };
  const source = readFileSync(resolve(__dirname, "../../mobile/hooks/useAgeVerification.ts"), "utf8");
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { module: mod, exports: mod.exports, require: (name: string) => { if (!(name in dependencies)) throw Error(name); return dependencies[name]; }, AbortController });
  return { store, request, start, browser, diagnostic, render() { cursor = 0; return mod.exports.useAgeVerification(); }, focus: () => focus!(), foreground: () => foreground!("active") };
}
const payload = (state: string, available = false) => ({ data: { data: { authenticated: true, state, available, allowed: true } } });
const tick = () => new Promise(resolve => setImmediate(resolve));

function renderScreen(status: assurance.ServerAgeStatus | null, owner: string | null, options: { loading?: boolean; failed?: boolean; screen?: string; platform?:string } = {}) {
  const router = { push: vi.fn(), replace: vi.fn() }, check = vi.fn(), openURL = vi.fn();
  const jsx = (type: any, props: any) => ({ type, props });
  const effects: (() => void | (() => void))[] = [];
  const dependencies: Record<string, any> = {
    '@shopify/flash-list': {FlashList:'List'},
    '@/services/adult-catalog': {fetchAdultPage:vi.fn().mockRejectedValue({response:{status:403}}),INITIAL_ADULT_FILTER:'pageSize=12'},
    '@/components/product/CatalogSkeleton':{CatalogSkeleton:'Skeleton'},
    "@/services/api": { api: { get: vi.fn().mockRejectedValue({ response: { status: 403 } }) }, requestReviewedAppStoreCatalog: vi.fn() },
    '@/components/product/ResilientProductImage': { ResilientProductImage: 'PrivateImage' },
    '@/hooks/useProductFavorites': { useProductFavorites: () => ({ favoriteIds: {}, toggleFavorite() {} }) },
    '@/lib/private-catalog-cache': { privateCacheDiagnostics:()=>({consumers:0}),clearPrivateCatalog() {}, privateCatalogKey: (_o:any,_t:any,q:any) => q, readPrivateCatalog: () => null, storePrivateCatalog() {} },
    '@/lib/performance-trace': { trace() {},registerPerformanceGauge(){return ()=>{};} },
    '@/stores/authStore': { useAuthStore: Object.assign((select:any) => select({customer:owner?{id:owner}:null,token:owner?'fixture':null}), {getState:()=>({customer:owner?{id:owner}:null,token:owner?'fixture':null})}) },
    "@/components/product/ProductCard": { ProductCard: "ProductCard" },
    react: { useMemo:(fn:any)=>fn(), useCallback: (fn:any) => fn, useRef: (value:any) => ({current:value}), useState: (initial: any) => [initial, vi.fn()], useEffect: (effect: () => void) => effects.push(effect) }, "react/jsx-runtime": { jsx, jsxs: jsx },
    "react-native": { Platform:{OS:options.platform??"ios"}, useWindowDimensions:()=>({width:390,fontScale:1}), AppState:{addEventListener:()=>({remove(){}})}, FlatList:"List", Modal:"Modal", TextInput:"Input", RefreshControl:"Refresh", PixelRatio: { getFontScale: () => 1 }, ActivityIndicator: "Spinner", Linking: { openURL }, ScrollView: "Scroll", StyleSheet: { create: (styles: any) => styles }, Text: "Text", TouchableOpacity: "Button", View: "View" },
    "expo-router": { useFocusEffect: (effect:any) => effects.push(effect), Stack: { Screen: "Screen" }, useRouter: () => router }, "react-native-safe-area-context": { SafeAreaView: "SafeArea" },
    "@expo/vector-icons/Ionicons": "Icon", "expo-linear-gradient": { LinearGradient: "Gradient" }, "@/hooks/useAgeVerification": { useAgeVerification: () => ({ owner, status, failed: options.failed ?? false, loading: options.loading ?? false, check }) },
    "@/lib/age-assurance": assurance, "@/lib/auth-return": { authEntryRoute }, "@/lib/legalLinks": { LEGAL_LINKS: { privacy: "https://kabijoux.com.br/privacidade" } }, "@/constants/theme": { Colors: {} },
  };
  const source = readFileSync(resolve(__dirname, `../../mobile/app/${options.screen ?? "acesso-18"}.tsx`), "utf8"), mod = { exports: {} as any };
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, { module: mod, exports: mod.exports, setTimeout, clearTimeout, setInterval, clearInterval, URLSearchParams, AbortController, performance, require: (name: string) => { if (!(name in dependencies)) throw Error(name); return dependencies[name]; } });
  const buttons: any[] = [];
  function walk(node: any) { if (Array.isArray(node)) { node.forEach(walk); return; } if (!node?.props) return; if (node.type === "Button") buttons.push(node); walk(node.props.children); }
  walk(mod.exports.default());
  return { router, check, openURL, primary: buttons[0], effects, runEffects: () => effects.map(effect => effect()) };
}

describe("actual native age screen navigation", () => {
  it("asks for authentication and carries the safe age return destination", () => {
    const s = renderScreen(null, null); s.primary.props.onPress();
    expect(s.router.push).toHaveBeenCalledWith({ pathname: "/(auth)/entrada", params: { returnTo: "/acesso-18" } });
    expect(s.check).not.toHaveBeenCalled(); expect(s.openURL).not.toHaveBeenCalled();
  });
  it("a verification attempt rechecks real status without a provider or store redirect", () => {
    const s = renderScreen(assurance.normalizeServerAgeStatus(payload("UNVERIFIED").data.data), "synthetic"); s.primary.props.onPress();
    expect(s.check).toHaveBeenCalledWith(true); expect(s.router.push).not.toHaveBeenCalled(); expect(s.router.replace).not.toHaveBeenCalled(); expect(s.openURL).not.toHaveBeenCalled();
  });
  it.each(["UNDERAGE", "REVOKED"])("keeps navigation within the filtered general store for %s", state => {
    const s = renderScreen(assurance.normalizeServerAgeStatus(payload(state).data.data), "synthetic"); s.primary.props.onPress();
    expect(s.router.replace).toHaveBeenCalledWith("/(tabs)"); expect(s.check).not.toHaveBeenCalled(); expect(s.openURL).not.toHaveBeenCalled();
  });
  it("automatically opens the dedicated native storefront after server proof", () => {
    const s = renderScreen(assurance.normalizeServerAgeStatus(payload("VERIFIED").data.data), "synthetic"); s.runEffects();
    expect(s.router.replace).toHaveBeenCalledWith("/sex-shop");
    expect(s.router.replace).not.toHaveBeenCalledWith("/(tabs)"); expect(s.openURL).not.toHaveBeenCalled();
  });
  it.each(["PENDING", "UNDERAGE", "REVOKED", "EXPIRED"])("does not automatically open the storefront for %s", state => {
    const s = renderScreen(assurance.normalizeServerAgeStatus(payload(state).data.data), "synthetic"); const cleanup=s.runEffects();
    expect(s.router.replace).not.toHaveBeenCalled(); cleanup.forEach(fn => { if (typeof fn === "function") fn(); });
  });
  it("rechecks a pending result automatically and cancels the timer on exit", async () => {
    vi.useFakeTimers();
    try { const s=renderScreen(assurance.normalizeServerAgeStatus(payload("PENDING").data.data), "synthetic"); const cleanup=s.runEffects();
      await vi.advanceTimersByTimeAsync(5000); expect(s.check).toHaveBeenCalledExactlyOnceWith();
      cleanup.forEach(fn=>{if(typeof fn==="function")fn()}); await vi.advanceTimersByTimeAsync(10000); expect(s.check).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
  it.each([{loading:true},{failed:true}])("does not navigate on a stale verification during %j", options => {
    const s=renderScreen(assurance.normalizeServerAgeStatus(payload("VERIFIED").data.data),"synthetic",options); s.runEffects(); expect(s.router.replace).not.toHaveBeenCalled();
  });
  it.each(["UNVERIFIED","EXPIRED","REVOKED","UNDERAGE"])("revalidates the dedicated storefront and returns %s to the age flow",async state=>{
    const s=renderScreen(assurance.normalizeServerAgeStatus(payload(state).data.data),"synthetic",{screen:"sex-shop"});const cleanup=s.runEffects();await tick();expect(s.router.replace).toHaveBeenCalledWith("/acesso-18");expect(s.openURL).not.toHaveBeenCalled();cleanup.forEach(fn=>{if(typeof fn==="function")fn()});
  });
});

describe("native age lifecycle", () => {
  it("recognizes valid proof on focus, then rechecks revocation in foreground", async () => {
    const h = hookHarness(); h.request.mockResolvedValueOnce(payload("VERIFIED")).mockResolvedValueOnce(payload("REVOKED"));
    h.render(); h.focus(); await tick();
    expect(h.render().status.state).toBe("VERIFIED");
    h.foreground(); await tick(); expect(h.render().status.state).toBe("REVOKED");
    expect(h.render().status).not.toHaveProperty("allowed");
  });
  it("never invents a provider session when the user presses verify", async () => {
    const h = hookHarness(); h.request.mockResolvedValue(payload("UNVERIFIED"));
    h.render(); h.focus(); await tick();
    await h.render().check(true);
    expect(h.render().failed).toBe(true);
    expect(h.diagnostic).toHaveBeenCalledWith("AGE_PROVIDER_UNAVAILABLE", undefined);
    expect(h.render().status.state).toBe("UNVERIFIED");
  });
  it("starts the actual hosted verifier but ignores claimed callback approval", async () => {
    const h = hookHarness(); h.request.mockResolvedValueOnce(payload("EXPIRED", true)).mockResolvedValueOnce(payload("PENDING", true));
    h.start.mockResolvedValue({ data: { data: { verificationUrl: "https://verify.didit.me/pt-BR/session/3FaJ9wLqX2Mz" } } });
    await h.render().check(true);
    expect(h.start).toHaveBeenCalledOnce(); expect(h.browser).toHaveBeenCalledWith("https://verify.didit.me/pt-BR/session/3FaJ9wLqX2Mz", verifier.AGE_APP_RETURN, { preferEphemeralSession: true });
    expect(h.render().status.state).toBe("PENDING"); expect(h.render().failed).toBe(false);
  });
  it("cancellation never grants proof and still refreshes server status", async () => {
    const h = hookHarness(); h.request.mockResolvedValue(payload("PENDING", true)); h.browser.mockResolvedValue({ type: "cancel" });
    h.start.mockResolvedValue({ data: { data: { verificationUrl: "https://verify.didit.me/session/3FaJ9wLqX2Mz" } } });
    await h.render().check(true); expect(h.render().status.state).toBe("PENDING"); expect(h.request).toHaveBeenCalledTimes(2);
  });
  it("rejects a provider response leading to an external store", async () => {
    const h = hookHarness(); h.request.mockResolvedValue(payload("UNVERIFIED", true)); h.start.mockResolvedValue({ data: { data: { verificationUrl: "https://kabijoux.com.br/categoria/sex-shop" } } });
    await h.render().check(true); expect(h.browser).not.toHaveBeenCalled(); expect(h.render().failed).toBe(true);
  });
  it("rechecks the current account if the session changes while the verifier is open", async () => {
    const h = hookHarness(); let finishBrowser: any;
    h.request.mockResolvedValue(payload("UNVERIFIED", true));
    h.start.mockResolvedValue({ data: { data: { verificationUrl: "https://verify.didit.me/session/3FaJ9wLqX2Mz" } } });
    h.browser.mockImplementation(() => new Promise(resolve => { finishBrowser = resolve; }));
    h.render(); const cleanup = h.focus(); await tick();
    const verification = h.render().check(true); await tick();
    const beforeForeground = h.request.mock.calls.length; h.foreground(); await tick(); expect(h.request.mock.calls.length).toBe(beforeForeground);
    cleanup(); h.store.customer = { id: "account-b" }; h.store.token = "session-b";
    h.request.mockResolvedValue(payload("UNVERIFIED", true)); h.render(); h.focus();
    finishBrowser({ type: "success", url: "com.kabijoux.app://acesso-18?status=Approved" }); await verification; await tick();
    expect(h.render().owner).toBe("account-b"); expect(h.render().status.state).toBe("UNVERIFIED"); expect(h.render().loading).toBe(false);
  });
  it("hides previous proof immediately on account or session changes and ignores late responses", async () => {
    const h = hookHarness(); let finish: any;
    h.request.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    h.render(); h.focus(); h.store.customer = { id: "account-b" }; h.store.token = "session-b";
    finish(payload("VERIFIED")); await tick();
    expect(h.render().status).toBeNull(); expect(h.render().loading).toBe(true);
  });
  it("discards an aborted focus request and records no cancellation error", async () => {
    const h = hookHarness(); let finish: any;
    h.request.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    h.render(); const cleanup = h.focus(); cleanup(); finish(payload("VERIFIED")); await tick();
    expect(h.render().status).toBeNull(); expect(h.diagnostic).not.toHaveBeenCalled();
  });
  it("recovers from network failure by reading fresh evidence", async () => {
    const h = hookHarness(); h.request.mockRejectedValueOnce({ response: { status: 503 }, secret: "never logged" }).mockResolvedValueOnce(payload("PENDING"));
    h.render(); h.focus(); await tick(); expect(h.render().failed).toBe(true);
    expect(h.diagnostic).toHaveBeenCalledWith("AGE_STATUS_FAILED", 503);
    await h.render().check(); expect(h.render().failed).toBe(false); expect(h.render().status.state).toBe("PENDING");
  });
  it("waits for session restoration and does not call protected endpoints anonymously", async () => {
    const h = hookHarness(); h.store.isLoading = true; h.render(); h.focus(); await tick(); expect(h.request).not.toHaveBeenCalled();
    h.store.isLoading = false; h.store.customer = null; h.render(); h.focus(); await tick(); expect(h.request).not.toHaveBeenCalled(); expect(h.render().loading).toBe(false);
  });
});
