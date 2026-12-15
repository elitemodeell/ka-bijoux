export const ADMIN_PERMISSIONS = [
  "dashboard.view", "orders.view", "orders.update_status", "customers.view",
  "products.view", "products.manage", "catalog.manage", "inventory.view",
  "inventory.adjust", "reports.view", "financial.view", "refunds.manage",
  "settings.manage", "integrations.manage", "team.manage", "audit.view", "notifications.view", "notifications.manage",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

const defaults: Record<string, readonly AdminPermission[]> = {
  SUPER_ADMIN: ADMIN_PERMISSIONS,
  ADMIN: ADMIN_PERMISSIONS,
  MANAGER: ["dashboard.view", "orders.view", "orders.update_status", "customers.view", "products.view", "inventory.view", "reports.view", "financial.view", "notifications.view"],
  EMPLOYEE: ["dashboard.view", "orders.view", "orders.update_status", "customers.view", "products.view", "inventory.view", "notifications.view"],
};

export function effectivePermissions(role: string, custom: readonly string[] = []): AdminPermission[] {
  if (role === "SUPER_ADMIN" || role === "ADMIN") return [...ADMIN_PERMISSIONS];
  const allowed = new Set<string>(ADMIN_PERMISSIONS.filter(p => !["team.manage", "notifications.manage"].includes(p)));
  return [...new Set(custom)]
    .filter((permission): permission is AdminPermission => allowed.has(permission));
}

export function defaultPermissions(role: string): AdminPermission[] { return [...(defaults[role] ?? [])]; }

export function apiAdminPermission(path: string, method: string): AdminPermission | null {
  const read = ["GET", "HEAD"].includes(method);
  if (["/api/admin/me", "/api/admin/account/password", "/api/admin/account/security"].includes(path)) return null;
  if (path.startsWith("/api/admin/adult-commercial")) return "products.manage";
  if (path.startsWith("/api/admin/notification-settings")) return "notifications.manage";
  if (path.startsWith("/api/admin/notifications")) return "notifications.view";
  if (path.startsWith("/api/admin/team")) return "team.manage";
  if (path.startsWith("/api/admin/audit")) return "audit.view";
  if (path.startsWith("/api/admin/orders") && path.endsWith("/refund")) return "refunds.manage";
  if (path.startsWith("/api/orders") || path.startsWith("/api/admin/orders")) return read ? "orders.view" : "orders.update_status";
  if (path.startsWith("/api/products/")) return "products.manage";
  if (path.startsWith("/api/products") || path.startsWith("/api/admin/products") || path.startsWith("/api/admin/seed-catalog")) return read && !path.includes("seed-catalog") ? "products.view" : "products.manage";
  if (path.startsWith("/api/admin/dashboard")) return "dashboard.view";
  if (path.startsWith("/api/admin/reports")) return "reports.view";
  if (path.startsWith("/api/admin/settings") || path.startsWith("/api/admin/play-distribution")) return "settings.manage";
  if (path.startsWith("/api/admin/home-curation") || path.startsWith("/api/admin/stories") || path.startsWith("/api/admin/reviews") || path.startsWith("/api/categories")) return "catalog.manage";
  return "settings.manage";
}

export function hasPermission(role: string, custom: readonly string[], permission: AdminPermission) {
  return role === "SUPER_ADMIN" || role === "ADMIN" || effectivePermissions(role, custom).includes(permission);
}

export const ADMIN_ROUTE_PERMISSIONS: Array<[string, AdminPermission]> = [
  ["/admin/configuracoes/notificacoes", "notifications.manage"],
  ["/admin/equipe", "team.manage"], ["/admin/configuracoes", "settings.manage"], ["/admin/relatorios", "reports.view"],
  ["/admin/estoque", "inventory.view"], ["/admin/clientes", "customers.view"], ["/admin/pedidos", "orders.view"],
  ["/admin/produtos/revisao-18", "products.manage"],
  ["/admin/produtos", "products.view"], ["/admin/curadoria", "catalog.manage"], ["/admin/categorias", "catalog.manage"],
  ["/admin/stories", "catalog.manage"], ["/admin/avaliacoes", "catalog.manage"], ["/admin/distribuicao-play", "settings.manage"],
  ["/admin/dashboard", "dashboard.view"],
  ["/admin/notificacoes", "notifications.view"],
];
