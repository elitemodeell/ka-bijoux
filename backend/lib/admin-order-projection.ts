import { hasPermission } from "@/lib/admin-permissions";
type Access = { role: string; permissions: string[] };
export function projectAdminOrder(order: unknown, admin: Access) {
  const values = hasPermission(admin.role, admin.permissions, "financial.view");
  const source = order && typeof order === "object" ? order as Record<string, unknown> : {};
  const allowed = ["id", "orderNumber", "status", "subtotal", "shippingPrice", "discount", "total", "shippingType", "shippingTrackingCode", "shippingOptionId", "shippingServiceName", "shippingEstimatedDays", "createdAt", "updatedAt", "items", "payment", "customer", "address", "statusHistory"];
  const record = Object.fromEntries(allowed.filter(key => key in source).map(key => [key, source[key]])) as Record<string, unknown> & { items?: Array<Record<string, unknown>>; payment?: { method?: unknown; status?: unknown } | null; customer?: Record<string, unknown> };
  return {
    ...record,
    ...(!values ? { total: null, subtotal: null, shippingPrice: null, discount: null } : {}),
    items: record.items?.map(item => ({ ...Object.fromEntries(["id", "productName", "productImage", "variationName", "sku", "quantity", "unitPrice", "totalPrice"].map(key => [key, item[key]])), ...(!values ? { unitPrice: null, totalPrice: null } : {}) })),
    payment: record.payment ? { method: record.payment.method, status: record.payment.status } : null,
    customer: record.customer && hasPermission(admin.role, admin.permissions, "customers.view") ? record.customer : { name: record.customer?.name ?? "Cliente" },
    canViewValues: values,
    canUpdateStatus: hasPermission(admin.role, admin.permissions, "orders.update_status"),
  };
}
