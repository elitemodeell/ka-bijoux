import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { hashSecret } from "../adult-access";
import { providerConfig, startProviderSession, POLICY_VERSION, type AgeEvent } from "./provider";
import { diditConfigured } from "./didit";
import { startDiditVerification } from "./didit-service";

export async function startAgeVerification(customerId: string, client: "web" | "ios" = "web") {
  if (diditConfigured()) return startDiditVerification(customerId, client);
  const config = providerConfig(); // Fail before DB writes if no real provider is configured.
  const nonce = randomBytes(32).toString("base64url");
  const attempt = await prisma.$transaction(async tx => {
    // Serialize starts for this account, including parallel requests.
    await tx.$queryRaw`SELECT "id" FROM "customers" WHERE "id" = ${customerId} FOR UPDATE`;
    const recent = await tx.ageVerificationAttempt.count({ where: { customerId, createdAt: { gt: new Date(Date.now() - 86_400_000) } } });
    if (recent >= 3) throw new Error("AGE_ATTEMPT_LIMIT");
    const current = await tx.ageVerification.findUnique({ where: { customerId } });
    if (current?.status === "UNDERAGE" || current?.status === "REVOKED") throw new Error("AGE_REVIEW_REQUIRED");
    const created = await tx.ageVerificationAttempt.create({ data: { customerId, provider: config.id, nonceHash: hashSecret(nonce), expiresAt: new Date(Date.now() + 30 * 60_000) } });
    await tx.ageVerification.upsert({ where: { customerId }, create: { customerId, status: "PENDING", currentAttemptId: created.id, provider: config.id }, update: { status: "PENDING", currentAttemptId: created.id, verifiedAt: null, validUntil: null, provider: config.id, policyVersion: POLICY_VERSION } });
    return created;
  });
  try {
    const session = await startProviderSession({ attemptId: attempt.id, nonce });
    await prisma.ageVerificationAttempt.update({ where: { id: attempt.id }, data: { providerSessionId: session.sessionId } });
    return { verificationUrl: session.verificationUrl };
  } catch (error) {
    await prisma.$transaction([
      prisma.ageVerificationAttempt.update({ where: { id: attempt.id }, data: { status: "INCONCLUSIVE", completedAt: new Date() } }),
      prisma.ageVerification.updateMany({ where: { customerId, currentAttemptId: attempt.id }, data: { status: "INCONCLUSIVE" } }),
    ]);
    throw error;
  }
}

export async function applyAgeEvent(event: AgeEvent) {
  const config = providerConfig();
  return prisma.$transaction(async tx => {
    const attempt = await tx.ageVerificationAttempt.findUnique({ where: { id: event.reference } });
    if (!attempt || attempt.provider !== config.id || attempt.providerSessionId !== event.sessionId || attempt.nonceHash !== hashSecret(event.nonce)) throw new Error("EVENT_BINDING_INVALID");
    await tx.$queryRaw`SELECT "customerId" FROM "age_verifications" WHERE "customerId" = ${attempt.customerId} FOR UPDATE`;
    const current = await tx.ageVerification.findUnique({ where: { customerId: attempt.customerId } });
    if (!current || current.currentAttemptId !== attempt.id) return { applied: false };
    // Late approvals cannot resurrect a revoked/underage/expired/finished attempt.
    if (event.decision !== "REVOKED" && (attempt.status !== "PENDING" || attempt.expiresAt <= new Date() || ["UNDERAGE", "REVOKED"].includes(current.status))) return { applied: false };
    const occurredAt = new Date(event.occurredAt);
    if (occurredAt < attempt.createdAt || (attempt.lastEventAt && occurredAt <= attempt.lastEventAt)) return { applied: false };
    const validUntil = event.decision === "VERIFIED" ? new Date(Date.now() + 30 * 86_400_000) : null;
    await tx.ageVerificationAttempt.update({ where: { id: attempt.id }, data: { status: event.decision, completedAt: new Date(), lastEventAt: occurredAt } });
    await tx.ageVerification.update({ where: { customerId: attempt.customerId }, data: { status: event.decision, verifiedAt: event.decision === "VERIFIED" ? new Date() : null, validUntil, revokedAt: event.decision === "REVOKED" ? new Date() : null } });
    if (event.decision !== "VERIFIED") await tx.adultWebSession.deleteMany({ where: { customerId: attempt.customerId } });
    return { applied: true };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
