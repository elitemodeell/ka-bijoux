import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fakeDatabase = vi.hoisted(() => {
  type Like = { id: string; customerId: string | null };
  const rows = new Map<string, Like>();
  const storeLike = {
    findUnique: async ({ where }: { where: { id: string } }) => {
      const row = rows.get(where.id);
      return row ? { ...row } : null;
    },
    upsert: async ({
      where,
      create,
      update,
    }: {
      where: { id: string };
      create: Like;
      update: Partial<Like>;
    }) => {
      const current = rows.get(where.id);
      const next = current ? { ...current, ...update } : { ...create };
      rows.set(where.id, next);
      return { ...next };
    },
    deleteMany: async ({ where }: { where: { id: string } }) => ({
      count: Number(rows.delete(where.id)),
    }),
    count: async () => rows.size,
  };
  return { rows, prisma: { storeLike } };
});

vi.mock("@/lib/prisma", () => ({ prisma: fakeDatabase.prisma }));

import { setStoreLike, storeLikeState } from "@/lib/store-likes";

const secret = "store-like-auth-account-test-secret";
const accountKey = (customerId: string) =>
  createHmac("sha256", secret).update(`ka-store-like:customer:${customerId}`).digest("hex");

describe("amor pela KA vinculado à conta", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = secret;
    fakeDatabase.rows.clear();
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
    vi.restoreAllMocks();
  });

  it("preserva curtidas anônimas legadas no total sem atribuí-las a um visitante", async () => {
    fakeDatabase.rows.set("legacy-anonymous-like", { id: "legacy-anonymous-like", customerId: null });

    await expect(storeLikeState(null)).resolves.toEqual({ count: 1, liked: false });
    expect(fakeDatabase.rows.get("legacy-anonymous-like")).toEqual({
      id: "legacy-anonymous-like",
      customerId: null,
    });
  });

  it("registra no máximo uma curtida por conta mesmo com chamadas repetidas", async () => {
    await expect(setStoreLike("customer-a", true)).resolves.toEqual({ count: 1, liked: true });
    await expect(setStoreLike("customer-a", true)).resolves.toEqual({ count: 1, liked: true });

    expect(fakeDatabase.rows.get(accountKey("customer-a"))).toEqual({
      id: accountKey("customer-a"),
      customerId: "customer-a",
    });
  });

  it("recupera a preferência da mesma conta em outro dispositivo", async () => {
    await setStoreLike("customer-a", true);

    await expect(storeLikeState("customer-a")).resolves.toEqual({ count: 1, liked: true });
    await expect(storeLikeState("customer-b")).resolves.toEqual({ count: 1, liked: false });
  });

  it("retira somente a curtida da conta autenticada e preserva o total legado", async () => {
    fakeDatabase.rows.set("legacy-anonymous-like", { id: "legacy-anonymous-like", customerId: null });
    await setStoreLike("customer-a", true);
    await setStoreLike("customer-b", true);

    await expect(setStoreLike("customer-a", false)).resolves.toEqual({ count: 2, liked: false });
    expect(fakeDatabase.rows.has(accountKey("customer-a"))).toBe(false);
    expect(fakeDatabase.rows.has(accountKey("customer-b"))).toBe(true);
    expect(fakeDatabase.rows.has("legacy-anonymous-like")).toBe(true);
  });
});
