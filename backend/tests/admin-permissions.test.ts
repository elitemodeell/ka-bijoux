import { describe, expect, it } from "vitest";
import { effectivePermissions, hasPermission } from "@/lib/admin-permissions";

describe("admin permissions", () => {
  it("keeps full access for the existing owner roles", () => {
    expect(hasPermission("SUPER_ADMIN", [], "team.manage")).toBe(true);
    expect(hasPermission("ADMIN", [], "integrations.manage")).toBe(true);
  });

  it("uses least privilege for employees", () => {
    expect(hasPermission("EMPLOYEE", [], "orders.view")).toBe(false);
    expect(hasPermission("EMPLOYEE", ["orders.view"], "orders.view")).toBe(true);
    expect(hasPermission("EMPLOYEE", [], "products.manage")).toBe(false);
    expect(hasPermission("EMPLOYEE", [], "refunds.manage")).toBe(false);
  });

  it("does not delegate owner-only team or email recipient administration", () => {
    expect(hasPermission("MANAGER", ["team.manage", "notifications.manage"], "team.manage")).toBe(false);
    expect(hasPermission("EMPLOYEE", ["notifications.manage"], "notifications.manage")).toBe(false);
  });

  it("accepts only known custom permissions", () => {
    expect(effectivePermissions("EMPLOYEE", ["reports.view", "invalid.permission"])).toContain("reports.view");
    expect(effectivePermissions("EMPLOYEE", ["invalid.permission"])).not.toContain("invalid.permission");
  });
});
