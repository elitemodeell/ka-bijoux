import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { rateLimit, RATE_LIMITS } from "@/lib/ratelimit";
import { checkAdminPasswordOrigin, passwordResponse, passwordError, sendAdminPasswordRecovery } from "@/lib/admin-password";

export const maxDuration = 60;
const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) }).strict();
export async function POST(request: NextRequest) {
  try {
    checkAdminPasswordOrigin(request);
    const limited = await rateLimit(request, { ...RATE_LIMITS.passwordResetIp, keyPrefix: "admin-forgot-ip" });
    if (limited) return limited;
    const { email } = schema.parse(await request.json());
    const accountLimited = await rateLimit(request, { ...RATE_LIMITS.forgotPassword, keyPrefix: "admin-forgot-email" }, email);
    if (accountLimited) return accountLimited;
    // Same immediate response for known, unknown and inactive administrative e-mails.
    after(async () => { try { await sendAdminPasswordRecovery(email); } catch { console.error("admin_password_recovery_failed"); } });
    return passwordResponse({ message: "Se o e-mail corresponder a uma conta administrativa ativa, enviaremos um link de recuperação. Confira também o spam." }, 202);
  } catch (error) { return passwordError(error); }
}
