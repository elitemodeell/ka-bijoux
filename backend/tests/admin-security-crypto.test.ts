import { beforeEach, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { process.env.JWT_SECRET = "test-admin-security-only"; });
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/admin-audit", () => ({ writeAdminAudit: vi.fn() }));
import { base32, totp, validCounter, encryptSecret, decryptSecret, recoveryHash, newRecoveryCodes, mfaProof } from "@/lib/admin-mfa";
import { emailAccessAllowed, tokenHash } from "@/lib/admin-verification";
beforeEach(() => { vi.stubEnv("ADMIN_MFA_ENCRYPTION_KEY", Buffer.alloc(32, 42).toString("base64")); });
describe("administrative security cryptography", () => {
  // RFC 6238 Appendix B SHA-1 vectors, reduced to the required six digits.
  const secret = base32(Buffer.from("12345678901234567890"));
  it.each([[59, "287082"], [1111111109, "081804"], [1111111111, "050471"], [1234567890, "005924"], [2000000000, "279037"], [20000000000, "353130"]])("matches RFC 6238 at %s seconds", (time, expected) => {
    expect(totp(secret, Math.floor(Number(time) / 30))).toBe(expected);
  });
  it("accepts a bounded clock drift and rejects replay, malformed and old codes", () => {
    const now = 1234567890_000, counter = Math.floor(now / 30000);
    expect(validCounter(secret, totp(secret, counter), -1, now)).toBe(counter);
    expect(validCounter(secret, totp(secret, counter - 1), -1, now)).toBe(counter - 1);
    expect(validCounter(secret, totp(secret, counter + 1), -1, now)).toBe(counter + 1);
    expect(validCounter(secret, totp(secret, counter), counter, now)).toBeNull();
    expect(validCounter(secret, totp(secret, counter - 2), -1, now)).toBeNull();
    expect(validCounter(secret, "foo", -1, now)).toBeNull();
  });
  it("encrypts with a random IV, binds the ciphertext to the account and detects tampering", () => {
    const encrypted = encryptSecret(secret, "staff");
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted, "staff")).toBe(secret);
    expect(encryptSecret(secret, "staff")).not.toBe(encrypted);
    expect(() => decryptSecret(encrypted, "other-account")).toThrow();
    const parts = encrypted.split("."); parts[2] = Buffer.alloc(16).toString("base64url");
    expect(() => decryptSecret(parts.join("."), "staff")).toThrow();
  });
  it("fails closed without a dedicated encryption key", () => {
    vi.stubEnv("ADMIN_MFA_ENCRYPTION_KEY", "bad"); expect(() => encryptSecret(secret, "staff")).toThrow("indisponível");
  });
  it("issues ten independent 128-bit recovery codes and stores only account-bound hashes", () => {
    const codes = newRecoveryCodes(); expect(codes).toHaveLength(10); expect(new Set(codes).size).toBe(10);
    codes.forEach(code => expect(code).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{8}){3}$/));
    expect(recoveryHash("staff", codes[0])).toMatch(/^[0-9a-f]{64}$/);
    expect(recoveryHash("staff", codes[0])).not.toBe(recoveryHash("other", codes[0]));
    const a = { id: "staff", mfaSecretEncrypted: encryptSecret(secret, "staff"), mfaLastCounter: -1, mfaRecoveryCodeHashes: [recoveryHash("staff", codes[0])] };
    const proof = mfaProof(a, codes[0]); expect(proof.data.mfaRecoveryCodeHashes).toEqual([]);
    expect(() => mfaProof({ ...a, mfaRecoveryCodeHashes: [] }, codes[0])).toThrow("inválido");
  });
  it("permits only confirmed accounts or the explicit migration exception", () => {
    expect(emailAccessAllowed({ emailVerificationRequired: true, emailVerifiedAt: null })).toBe(false);
    expect(emailAccessAllowed({})).toBe(false);
    expect(emailAccessAllowed({ emailVerificationRequired: false })).toBe(true);
    expect(emailAccessAllowed({ emailVerificationRequired: true, emailVerifiedAt: new Date() })).toBe(true);
    expect(tokenHash("token")).toHaveLength(64);
  });
});
