import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import { prisma } from "./prisma";
import { CURRENT_REQUEST_AGE, requestScopedCustomer } from './distribution-context';
import { Prisma } from '@prisma/client';
import { getSupabaseUser, isSupabaseAuthTransitionEnabled } from "./supabase-auth";
import type { AdminPermission } from "./admin-permissions";
import { hasPermission, apiAdminPermission } from "./admin-permissions";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error("JWT_SECRET não configurado nas variáveis de ambiente");

export interface CustomerPayload {
  id: string;
  email: string;
  name: string;
}

export interface AdminPayload {
  id: string;
  email: string;
  role: string;
  sessionVersion: number;
  permissions: string[];
  mfaVerified?: boolean;
}

// Legado temporário. Remover após a janela SUPABASE_AUTH_LEGACY_JWT_ACCEPT_UNTIL.
export function signCustomerToken(payload: CustomerPayload): string {
  return jwt.sign(payload, JWT_SECRET!, { expiresIn: "7d", algorithm: "HS256" });
}

export function signAdminToken(payload: AdminPayload): string {
  return jwt.sign(payload, JWT_SECRET! + "-admin", { expiresIn: "24h", algorithm: "HS256" });
}

export function verifyCustomerToken(token: string): CustomerPayload {
  return jwt.verify(token, JWT_SECRET!, { algorithms: ["HS256"] }) as CustomerPayload;
}

export function verifyAdminToken(token: string): AdminPayload {
  return jwt.verify(token, JWT_SECRET! + "-admin", { algorithms: ["HS256"] }) as AdminPayload;
}

function legacyCustomerJwtAllowed() {
  if (!isSupabaseAuthTransitionEnabled()) return true;
  const cutoff = process.env.SUPABASE_AUTH_LEGACY_JWT_ACCEPT_UNTIL?.trim();
  return Boolean(cutoff && Number.isFinite(Date.parse(cutoff)) && Date.now() < Date.parse(cutoff));
}

export async function getCustomerFromRequest(req: NextRequest): Promise<CustomerPayload | null> {
  const scoped = requestScopedCustomer(req.headers.get('authorization'));
  if (scoped) return scoped; // same request/token only; no cross-request auth cache
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.substring(7);
  const findCustomer = async (id: string, supabaseIdentity: boolean): Promise<CustomerPayload | null> => {
    if (req.headers.get('x-ka-reviewed-catalog') === 'reviewed-v1' && req.nextUrl?.pathname.startsWith('/api/app-store/')) {
      const rows = await prisma.$queryRaw<Array<CustomerPayload & { age: any }>>`SELECT c.id,c.email,c.name,to_jsonb(a) AS age FROM public.customers c
        LEFT JOIN public.age_verifications a ON a."customerId"=c.id WHERE c.active AND ${supabaseIdentity ? Prisma.sql`c."authUserId"=${id}::uuid` : Prisma.sql`c.id=${id}`} LIMIT 1`;
      const row = rows[0]; if (!row) return null;
      const customer = { id: row.id, email: row.email, name: row.name };
      const age = row.age ? { ...row.age, verifiedAt: row.age.verifiedAt ? new Date(row.age.verifiedAt) : null, validUntil: row.age.validUntil ? new Date(row.age.validUntil) : null, revokedAt: row.age.revokedAt ? new Date(row.age.revokedAt) : null } : null;
      Object.defineProperty(customer, CURRENT_REQUEST_AGE, { value: age });
      return customer;
    }
    return prisma.customer.findFirst({ where: { ...(supabaseIdentity ? { authUserId: id } : { id }), active: true }, select: { id: true, email: true, name: true } });
  };

  if (isSupabaseAuthTransitionEnabled()) {
    try {
      const { data, error } = await getSupabaseUser(token);
      if (!error && data.user) {
        const customer = await findCustomer(data.user.id, true);
        if (customer) return customer;
      }
    } catch {
      // A ponte legada abaixo só permanece ativa até a data de corte explícita.
    }
  }

  if (!legacyCustomerJwtAllowed()) return null;
  try {
    const payload = verifyCustomerToken(token);
    const customer = await findCustomer(payload.id, false);
    return customer ?? null;
  } catch {
    return null;
  }
}

export async function requireCustomer(req: NextRequest) {
  const customer = await getCustomerFromRequest(req);
  if (!customer) throw new Error("Não autorizado");
  return customer;
}

export async function getAdminFromRequest(req: NextRequest): Promise<AdminPayload | null> {
  try {
    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("ka-admin-token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;
    if (!token) return null;
    return verifyAdminToken(token);
  } catch {
    return null;
  }
}

export async function requireAdmin(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) throw new Error("Acesso não autorizado");

  const dbAdmin = await prisma.admin.findUnique({
    where: { id: admin.id, active: true },
    select: { id: true, name: true, email: true, role: true, permissions: true, active: true, sessionVersion: true, mustChangePassword: true, emailVerifiedAt: true, emailVerificationRequired: true, mfaEnabledAt: true },
  });
  if (!dbAdmin) throw new Error("Admin não encontrado");
  if (admin.sessionVersion !== dbAdmin.sessionVersion) throw new Error("Sessão revogada");
  if (!dbAdmin.emailVerifiedAt && dbAdmin.emailVerificationRequired) throw new Error("Acesso não autorizado");
  if (dbAdmin.mfaEnabledAt && !admin.mfaVerified) throw new Error("Acesso não autorizado");
  if (dbAdmin.mustChangePassword && !["/api/admin/me", "/api/admin/account/password"].includes(req.nextUrl.pathname)) throw new Error("Troca de senha obrigatória");
  const required = apiAdminPermission(req.nextUrl.pathname, req.method);
  if (required && !hasPermission(dbAdmin.role, dbAdmin.permissions, required)) throw new Error("Acesso proibido");
  if (required === "reports.view" && !hasPermission(dbAdmin.role, dbAdmin.permissions, "financial.view")) throw new Error("Acesso proibido");
  return dbAdmin;
}

export async function requireAdminPermission(req: NextRequest, permission: AdminPermission) {
  const admin = await requireAdmin(req);
  if (["team.manage", "notifications.manage"].includes(permission) && !["SUPER_ADMIN", "ADMIN"].includes(admin.role)) throw new Error("Acesso proibido");
  if (!hasPermission(admin.role, admin.permissions, permission)) throw new Error("Acesso proibido");
  return admin;
}
