import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_ROUTE_PERMISSIONS } from "@/lib/admin-permissions";
import { adminNavigation } from "@/components/admin/admin-navigation";

const db = vi.hoisted(() => ({
  order: { groupBy: vi.fn(), findMany: vi.fn(), aggregate: vi.fn() },
  product: { count: vi.fn(), fields: { minStock: { name: "minStock" } } },
  customer: { count: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { getOperationalDashboard } from "@/lib/admin-operational-dashboard";

beforeEach(() => {
  vi.resetAllMocks();
  db.order.groupBy.mockResolvedValue([{ status: "PAGAMENTO_APROVADO", _count: { _all: 3 } }]);
  db.order.findMany.mockResolvedValue([]);
  db.product.count.mockResolvedValue(12);
  db.customer.count.mockResolvedValue(4);
  db.order.aggregate.mockResolvedValue({ _sum: { total: 0 }, _count: 0 });
});

describe("permission-scoped operational dashboard", () => {
  it("does not query unauthorized modules or expose invented zero metrics", async () => {
    const data = await getOperationalDashboard({ role: "EMPLOYEE", permissions: ["dashboard.view"] });
    expect(db.order.groupBy).not.toHaveBeenCalled(); expect(db.order.findMany).not.toHaveBeenCalled();
    expect(db.order.aggregate).not.toHaveBeenCalled(); expect(db.product.count).not.toHaveBeenCalled(); expect(db.customer.count).not.toHaveBeenCalled();
    expect(data.products).toBeNull(); expect(data.customers).toBeNull(); expect(data.lowStock).toBeNull();
  });
  it("returns real grouped counts and a bounded minimal order projection without values", async () => {
    const data = await getOperationalDashboard({ role: "EMPLOYEE", permissions: ["dashboard.view", "orders.view"] });
    expect(data.counters.PAGAMENTO_APROVADO).toBe(3);
    expect(db.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 6, select: expect.objectContaining({ total: false }) }));
    expect(db.order.findMany.mock.calls[0][0].select.customer).toBeUndefined();
    expect(db.order.aggregate).not.toHaveBeenCalled();
  });
  it("requires both order and financial access before querying revenue", async () => {
    await getOperationalDashboard({ role: "EMPLOYEE", permissions: ["financial.view"] });
    expect(db.order.aggregate).not.toHaveBeenCalled();
    await getOperationalDashboard({ role: "MANAGER", permissions: ["orders.view", "financial.view"] });
    expect(db.order.aggregate).toHaveBeenCalledTimes(2);
    expect(db.order.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ select: expect.objectContaining({ total: true }) }));
  });
  it("only queries inventory when authorized and uses the configured minimum", async () => {
    await getOperationalDashboard({ role: "EMPLOYEE", permissions: ["inventory.view"] });
    expect(db.product.count).toHaveBeenCalledExactlyOnceWith({ where: { active: true, stock: { lte: db.product.fields.minStock } } });
    expect(db.customer.count).not.toHaveBeenCalled();
  });
  it("preserves principal access", async () => {
    const data = await getOperationalDashboard({ role: "SUPER_ADMIN", permissions: [] });
    expect(data.values).toBe(true); expect(db.product.count).toHaveBeenCalledTimes(2); expect(db.customer.count).toHaveBeenCalledTimes(1);
  });
  it("protects every complementary navigation route with the same existing permission", () => {
    for (const item of adminNavigation) {
      const match = ADMIN_ROUTE_PERMISSIONS.filter(([route]) => item.href === route || item.href.startsWith(`${route}/`)).sort((a,b) => b[0].length - a[0].length)[0];
      // Product editing has an additional server/API products.manage gate.
      expect(match?.[1]).toBe(item.href === "/admin/produtos/bling" ? "products.view" : item.permission);
    }
  });
});
