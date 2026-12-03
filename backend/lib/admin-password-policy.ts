// Browser-safe policy shared by invitation, recovery and account password forms.
export const ADMIN_PASSWORD_MIN_LENGTH = 8;
export const ADMIN_PASSWORD_MAX_LENGTH = 72;
export const ADMIN_PASSWORD_HINT = "Use pelo menos 8 caracteres";

export function adminPasswordIssue(password: string): string | null {
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) return ADMIN_PASSWORD_HINT;
  if (password.length > ADMIN_PASSWORD_MAX_LENGTH) return "Use no máximo 72 caracteres.";
  if (new TextEncoder().encode(password).length > 72) return "A senha ultrapassa o limite de 72 bytes. Use menos caracteres.";
  return null;
}
