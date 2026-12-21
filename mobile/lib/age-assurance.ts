export type AgeVerificationState = "UNVERIFIED" | "PENDING" | "VERIFIED" | "REVIEW_DEMO" | "UNDERAGE" | "INCONCLUSIVE" | "EXPIRED" | "REVOKED";
export type ServerAgeStatus = { authenticated: boolean; state: AgeVerificationState; available: boolean };
const states: AgeVerificationState[] = ["UNVERIFIED", "PENDING", "VERIFIED", "REVIEW_DEMO", "UNDERAGE", "INCONCLUSIVE", "EXPIRED", "REVOKED"];

// Display only. Never turn a profile birth date, Apple hint or client boolean
// into authorization, and never persist a positive result across sessions.
export function normalizeServerAgeStatus(value: unknown): ServerAgeStatus {
  const closed: ServerAgeStatus = { authenticated: false, state: "UNVERIFIED", available: false };
  if (!value || typeof value !== "object" || Array.isArray(value)) return closed;
  const status = value as Record<string, unknown>;
  if (status.authenticated !== true) return closed;
  const state = states.includes(status.state as AgeVerificationState) ? status.state as AgeVerificationState : "UNVERIFIED";
  return { authenticated: true, state, available: status.available === true };
}

export function ageStatusCopy(status: ServerAgeStatus) {
  if (!status.authenticated) return { title: "Confirme sua maioridade", message: "Para continuar, precisamos confirmar que você tem 18 anos ou mais." };
  switch (status.state) {
    case "VERIFIED": return { title: "Maioridade comprovada", message: "Sua verificação está válida. Você pode continuar na seleção disponível na loja." };
    case "REVIEW_DEMO": return { title: "Acesso de demonstração para revisão", message: "Esta conta de revisão pode examinar a mesma vitrine +18 disponível aos clientes adultos verificados. A conta não possui comprovação de maioridade; clientes reais precisam confirmar sua idade." };
    case "UNDERAGE": return { title: "Acesso +18 indisponível", message: "Esta área é exclusiva para pessoas com 18 anos ou mais." };
    case "PENDING": return { title: "Verificação em andamento", message: "Aguarde a conclusão. Você pode acompanhar sua verificação por aqui." };
    case "EXPIRED": return { title: "Confirme sua maioridade", message: "Sua verificação venceu. Precisamos confirmar sua maioridade novamente." };
    case "REVOKED": return { title: "Verificação revogada", message: "Entre em contato com o atendimento para revisar sua verificação." };
    default: return { title: "Confirme sua maioridade", message: "Para continuar, precisamos confirmar que você tem 18 anos ou mais." };
  }
}

export const AGE_UNAVAILABLE_MESSAGE = "Não foi possível concluir sua verificação. Tente novamente.";

// A browser callback never becomes proof: only the authenticated server status.
export function needsAgeVerification(status: ServerAgeStatus) {
  return status.authenticated && ["UNVERIFIED", "INCONCLUSIVE", "EXPIRED"].includes(status.state);
}

export function agePrimaryAction(status: ServerAgeStatus, failed: boolean) {
  if (!status.authenticated) return { kind: "login", label: "Verificar minha idade" } as const;
  if (status.state === "VERIFIED" || status.state === "REVIEW_DEMO") return { kind: "store", label: "Acessar seleção +18" } as const;
  if (["UNDERAGE", "REVOKED"].includes(status.state)) return { kind: "store", label: "Continuar na loja" } as const;
  return { kind: "check", label: failed ? "Tentar novamente" : status.state === "PENDING" ? "Acompanhar verificação" : "Verificar minha idade" } as const;
}
