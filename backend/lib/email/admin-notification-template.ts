import { NOTIFICATION_LABELS, type AdminNotificationType, type NotificationSummary } from "@/lib/admin-notification-types";
import { LEGAL_IDENTITY } from "@/lib/legal-identity";

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export function buildAdminNotificationEmail(type: AdminNotificationType, data: NotificationSummary, orderId?: string | null, test = false) {
  const subject = `${test ? "[TESTE] " : ""}KA Bijoux — ${NOTIFICATION_LABELS[type]}`;
  const url = new URL(orderId ? `/admin/pedidos/${encodeURIComponent(orderId)}` : "/admin/dashboard", LEGAL_IDENTITY.website).href;
  const total = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(data.total ?? 0));
  const date = new Date(data.occurredAt ?? Date.now()).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const lines = [data.orderNumber ? `Número do pedido: ${data.orderNumber}` : data.label ?? "Aviso administrativo", ...(data.total != null ? [`Valor: ${total}`] : []), ...(data.quantity != null ? [`Produtos: ${data.quantity}`] : []), `Pagamento: ${data.paymentStatus === "PAGO" ? "Confirmado" : data.paymentStatus ?? "Não confirmado"}`, `Data e horário: ${date}`];
  return {
    subject, text: `${subject}\n\n${lines.join("\n")}\n\nVisualizar pedido (acesso restrito): ${url}\nReceber este e-mail não concede acesso ao painel.`,
    html: `<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"></head><body style="margin:0;background:#fff4f6;font-family:Arial,sans-serif;color:#262626"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:24px 12px"><table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="max-width:560px;margin:auto;background:white;border-radius:16px;overflow:hidden"><tr><td style="background:#FF4D6D;color:white;padding:24px;font-size:24px;font-weight:bold">KA Bijoux</td></tr><tr><td style="padding:24px"><h1 style="font-size:22px;margin-top:0">${escape(NOTIFICATION_LABELS[type])}</h1>${lines.map(line => `<p style="font-size:15px;line-height:1.6">${escape(line)}</p>`).join("")}<p style="margin-top:28px"><a href="${escape(url)}" style="display:inline-block;background:#FF4D6D;color:white;text-decoration:none;padding:15px 24px;border-radius:10px;font-weight:bold">Visualizar pedido</a></p><p style="font-size:12px;color:#666;line-height:1.6">O link exige autenticação e permissão. Receber este e-mail não cria uma conta nem concede acesso ao painel administrativo.</p></td></tr></table></td></tr></table></body></html>`,
  };
}
