import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { buildAdminNotificationEmail } from "@/lib/email/admin-notification-template";
import { sendTransactionalEmail } from "@/lib/email/resend";

describe.skipIf(process.env.RUN_ADMIN_EMAIL_PROVIDER_TEST !== "true")("Resend safe test address", () => {
  it("accepts the branded message and deduplicates an identical second request", async () => {
    // Only this explicitly enabled integration test may contact the safe provider address.
    vi.unstubAllGlobals();
    for (const file of [".env", ".env.local"]) Object.assign(process.env, parseEnv(readFileSync(file, "utf8")));
    const message = {
      to: "delivered@resend.dev",
      ...buildAdminNotificationEmail("PAYMENT_CONFIRMED", { orderNumber: "TESTE-SEM-COBRANCA-1048", total: "189.90", quantity: 3, paymentStatus: "PAGO", occurredAt: "2026-12-02T12:00:00Z" }, null, true),
      idempotencyKey: `admin-safe-proof/${randomUUID()}`,
      tags: [{ name: "flow", value: "admin-safe-proof" }],
    };
    const first = await sendTransactionalEmail(message);
    expect(first.ok, JSON.stringify(first)).toBe(true);
    const second = await sendTransactionalEmail(message);
    expect(second.ok, JSON.stringify(second)).toBe(true);
    if (!first.ok || !second.ok) throw new Error("Provider did not accept the safe test");
    expect(first.providerId).toBeTruthy(); expect(second.providerId).toBe(first.providerId);
    console.log(JSON.stringify({ recipient: "delivered@resend.dev", accepted: true, repeatedRequestDeduplicated: true, providerId: first.providerId }));
  }, 30000);
});
