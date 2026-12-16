import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { adultCustomer, canReadAdult, privateResponse } from "@/lib/adult-access";
import { ageState } from "@/lib/adult-policy";
import { apiSuccess } from "@/lib/utils";
import { providerReady } from "@/lib/age-verification/provider";
import { diditConfigured } from "@/lib/age-verification/didit";
import { reconcileDiditCustomer } from "@/lib/age-verification/didit-service";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const customer = await adultCustomer(req);
  if (!customer) return privateResponse(apiSuccess({ authenticated: false, state: "UNVERIFIED", allowed: false, available: providerReady() }));
  try {
    let evidence = await prisma.ageVerification.findUnique({ where: { customerId: customer.id } });
    if (evidence?.status === 'PENDING' && diditConfigured()) {
      await reconcileDiditCustomer(customer.id);
      evidence = await prisma.ageVerification.findUnique({ where: { customerId: customer.id } });
    }
    let state = ageState(evidence);
    if (state === "PENDING" && evidence?.currentAttemptId) {
      const attempt = await prisma.ageVerificationAttempt.findUnique({ where: { id: evidence.currentAttemptId }, select: { expiresAt: true } });
      if (!attempt || attempt.expiresAt <= new Date()) state = "EXPIRED";
    }
    return privateResponse(apiSuccess({ authenticated: true, state, allowed: await canReadAdult(req), available: providerReady() }));
  } catch { return privateResponse(apiSuccess({ authenticated: true, state: "UNVERIFIED", allowed: false, available: false })); }
}
