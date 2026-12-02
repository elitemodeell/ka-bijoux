import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/admin-permissions";

// Request-scoped only: never cache private administrative data across accounts.
export async function getOperationalDashboard(admin: { role: string; permissions: string[] }) {
  const can = (permission: Parameters<typeof hasPermission>[2]) => hasPermission(admin.role, admin.permissions, permission);
  const ordersAllowed = can("orders.view"), values = ordersAllowed && can("financial.view");
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const today = new Date(`${localDate}T00:00:00-03:00`);
  const month = new Date(`${localDate.slice(0, 7)}-01T00:00:00-03:00`);
  const [groups, recent, products, customers, lowStock, todaySales, monthSales] = await Promise.all([
    ordersAllowed ? prisma.order.groupBy({ by: ["status"], _count: { _all: true } }) : [],
    ordersAllowed ? prisma.order.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, orderNumber: true, status: true, createdAt: true, total: values, _count: { select: { items: true } } } }) : [],
    can("products.view") ? prisma.product.count({ where: { active: true } }) : null,
    can("customers.view") ? prisma.customer.count({ where: { active: true } }) : null,
    can("inventory.view") ? prisma.product.count({ where: { active: true, stock: { lte: prisma.product.fields.minStock } } }) : null,
    values ? prisma.order.aggregate({ where: { payment: { is: { status: "PAGO", paidAt: { gte: today } } } }, _sum: { total: true }, _count: true }) : null,
    values ? prisma.order.aggregate({ where: { payment: { is: { status: "PAGO", paidAt: { gte: month } } } }, _sum: { total: true } }) : null,
  ]);
  return { counters: Object.fromEntries(groups.map(row => [row.status, row._count._all])), recent, products, customers, lowStock, todaySales, monthSales, values };
}
