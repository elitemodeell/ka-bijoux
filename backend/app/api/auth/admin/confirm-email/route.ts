import { NextRequest } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/ratelimit";
import { checkAdminPasswordOrigin, newPasswordFields, passwordsMatch, passwordResponse, passwordError } from "@/lib/admin-password";
import { confirmVerification } from "@/lib/admin-verification";
const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("INVITE"), token: z.string().regex(/^[A-Za-z0-9_-]{43}$/), ...newPasswordFields }).strict().refine(passwordsMatch, "As senhas devem ser iguais."),
  z.object({ kind: z.enum(["VERIFY", "RECIPIENT"]), token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }).strict(),
]);
export async function POST(request: NextRequest) {
  try {
    checkAdminPasswordOrigin(request);
    const limited = await rateLimit(request, { limit: 10, windowMs: 15 * 60_000, keyPrefix: "admin-confirm-email", failClosed: true });
    if (limited) return limited;
    const input = schema.parse(await request.json());
    await confirmVerification(input.token, input.kind, input.kind === "INVITE" ? input.newPassword : undefined);
    return passwordResponse({ confirmed: true });
  } catch (error) { return passwordError(error); }
}
