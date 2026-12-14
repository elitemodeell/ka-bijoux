import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { hashSecret } from "../adult-access";
import { ageState } from "../adult-policy";
import { createDiditSession, diditConfig, DIDIT_POLICY_VERSION, retrieveDiditDecision, type DiditDecision } from "./didit";

export async function applyDiditDecision(decision: DiditDecision, observedAt = new Date()) {
  return prisma.$transaction(async tx => {
    const attempt = await tx.ageVerificationAttempt.findUnique({ where: { id: decision.attemptId } });
    if (!attempt || attempt.provider !== "didit" || attempt.providerSessionId !== decision.sessionId || attempt.nonceHash !== hashSecret(decision.nonce)) throw Error("DIDIT_BINDING_INVALID");
    await tx.$queryRaw`SELECT "customerId" FROM "age_verifications" WHERE "customerId" = ${attempt.customerId} FOR UPDATE`;
    const current = await tx.ageVerification.findUnique({ where: { customerId: attempt.customerId } });
    if (!current || current.currentAttemptId !== attempt.id || current.provider !== "didit") return { applied: false };
    if (observedAt < attempt.createdAt || (attempt.lastEventAt && observedAt < attempt.lastEventAt)) return { applied: false };
    let state = decision.state;
    if (state === "PENDING" && current.status === "VERIFIED") state = "REVOKED";
    if (state === "PENDING" && attempt.expiresAt <= new Date()) state = "EXPIRED";
    if (state === "PENDING" || current.status === state) return { applied: false };
    // A positive report can finish only the current, unexpired pending attempt.
    // Duplicate approvals cannot renew its validity or undo a revocation.
    if (state === "VERIFIED" && (attempt.status !== "PENDING" || attempt.expiresAt <= new Date() || current.status !== "PENDING")) return { applied: false };
    if (["REVOKED", "UNDERAGE"].includes(current.status)) return { applied: false };
    const now = new Date();
    await tx.ageVerificationAttempt.update({ where: { id: attempt.id }, data: { status: state, completedAt: now, lastEventAt: observedAt } });
    await tx.ageVerification.update({ where: { customerId: attempt.customerId }, data: {
      status: state, verifiedAt: state === "VERIFIED" ? now : null,
      validUntil: state === "VERIFIED" ? new Date(now.getTime() + 30 * 86_400_000) : null,
      revokedAt: state === "REVOKED" ? now : null, policyVersion: DIDIT_POLICY_VERSION,
    } });
    if (state !== "VERIFIED") await tx.adultWebSession.deleteMany({ where: { customerId: attempt.customerId } });
    return { applied: true };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function reconcileDiditCustomer(customerId: string) {
  const evidence = await prisma.ageVerification.findUnique({ where: { customerId } });
  if (evidence?.provider !== "didit" || evidence.status !== "PENDING" || !evidence.currentAttemptId) return;
  const attempt = await prisma.ageVerificationAttempt.findUnique({ where: { id: evidence.currentAttemptId } });
  if (!attempt || attempt.customerId !== customerId || !attempt.providerSessionId) return;
  await applyDiditDecision(await retrieveDiditDecision(attempt.providerSessionId));
}

export async function startDiditVerification(customerId: string, client: "web" | "ios") {
  const config = diditConfig(), nonce = randomBytes(32).toString("base64url");
  const reservation = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "customers" WHERE "id" = ${customerId} FOR UPDATE`;
    const current = await tx.ageVerification.findUnique({ where: { customerId } });
    if (ageState(current) === "VERIFIED") return { kind: "verified" as const };
    if (current?.status === "UNDERAGE" || current?.status === "REVOKED") throw Error("AGE_REVIEW_REQUIRED");
    if (current?.status === "PENDING" && current.currentAttemptId) {
      const existing = await tx.ageVerificationAttempt.findUnique({ where: { id: current.currentAttemptId } });
      if (existing && existing.customerId === customerId && existing.provider === "didit" && existing.expiresAt > new Date()) {
        if (!existing.providerSessionId) throw Error("AGE_START_IN_PROGRESS");
        return { kind: "existing" as const, attempt: existing };
      }
    }
    const recent = await tx.ageVerificationAttempt.count({ where: { customerId, createdAt: { gt: new Date(Date.now() - 86_400_000) } } });
    if (recent >= 3) throw Error("AGE_ATTEMPT_LIMIT");
    const attempt = await tx.ageVerificationAttempt.create({ data: { customerId, provider: config.id, nonceHash: hashSecret(nonce), expiresAt: new Date(Date.now() + 30 * 60_000) } });
    const data = { status: "PENDING" as const, currentAttemptId: attempt.id, verifiedAt: null, validUntil: null, revokedAt: null, provider: config.id, policyVersion: DIDIT_POLICY_VERSION };
    await tx.ageVerification.upsert({ where: { customerId }, create: { customerId, ...data }, update: data });
    return { kind: "created" as const, attempt };
  });
  if (reservation.kind === "verified") return { state: "VERIFIED" as const };
  if (reservation.kind === "existing") {
    const decision = await retrieveDiditDecision(reservation.attempt.providerSessionId!);
    if (decision.attemptId !== reservation.attempt.id || hashSecret(decision.nonce) !== reservation.attempt.nonceHash) throw Error("DIDIT_BINDING_INVALID");
    await applyDiditDecision(decision);
    return decision.state === "PENDING" ? { verificationUrl: decision.verificationUrl, state: decision.state } : { state: decision.state };
  }
  try {
    const session = await createDiditSession(reservation.attempt.id, nonce, client);
    await prisma.ageVerificationAttempt.update({ where: { id: reservation.attempt.id }, data: { providerSessionId: session.sessionId } });
    return { verificationUrl: session.verificationUrl, state: "PENDING" as const };
  } catch (error) {
    await prisma.$transaction([
      prisma.ageVerificationAttempt.updateMany({ where: { id: reservation.attempt.id, status: "PENDING" }, data: { status: "INCONCLUSIVE", completedAt: new Date() } }),
      prisma.ageVerification.updateMany({ where: { customerId, currentAttemptId: reservation.attempt.id, status: "PENDING" }, data: { status: "INCONCLUSIVE" } }),
    ]);
    throw error;
  }
}
