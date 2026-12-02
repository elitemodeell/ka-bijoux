"use client";
import { useEffect, useState } from "react";
import Header from "@/components/admin/Header";
import { NOTIFICATION_LABELS, type AdminNotificationType } from "@/lib/admin-notification-types";

type Recipient = { id: string; name: string; email: string; active: boolean; types: string[]; emailVerifiedAt?: string };
type Delivery = { id: string; targetId: string; status: string; attempts: number; createdAt: string; sentAt?: string; lastError?: string; providerId?: string };
type Data = { recipients: Recipient[]; settings: {type: AdminNotificationType; enabled: boolean}[]; deliveries: Delivery[]; total: number; page: number; emailConfigured: boolean; deliveryEnabled: boolean };
const blank = { name: "", email: "", active: true, types: ["PAYMENT_CONFIRMED"] };
const statusLabels: Record<string, string> = { SENT: "Aceito pelo provedor", PENDING: "Aguardando envio", PROCESSING: "Enviando", FAILED: "Falha", CANCELLED: "Cancelado" };

export default function NotificationSettingsPage() {
  const [data, setData] = useState<Data | null>(null), [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | null>(null), [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  async function load(signal?: AbortSignal) {
    const response = await fetch(`/api/admin/notification-settings?page=${page}`, { cache: "no-store", signal });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Não foi possível carregar.");
    setData(payload.data);
  }
  useEffect(() => { const controller = new AbortController(); void load(controller.signal).catch(e => { if (!controller.signal.aborted) setMessage(e.message); }); return () => controller.abort(); }, [page]);
  async function mutate(method: string, body: unknown) {
    if (busy) return; setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/notification-settings", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? payload.data?.error ?? "Não foi possível salvar.");
      setMessage(method === "POST" && (body as {action: string}).action === "test" ? "Teste colocado na fila. Consulte o histórico de envios." : "Configuração salva.");
      if (method === "POST" && (body as {action: string}).action === "create" || method === "PATCH" && (body as {recipient?: unknown}).recipient) { setEditing(null); setForm(blank); }
      await load();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Falha de conexão."); } finally { setBusy(false); }
  }
  return <div><Header title="Notificações" subtitle="Destinatários de vendas confirmadas e eventos administrativos" />
    <p className="mb-5 max-w-3xl text-sm text-gray-600">Os destinatários abaixo apenas recebem e-mails de vendas com pagamento confirmado, após confirmar o recebimento no próprio endereço. Não precisam ser funcionários ou clientes e não recebem conta, senha ou acesso ao painel. O link de confirmação vale por 24 horas.</p>
    {message && <p role="status" className="mb-5 rounded-xl bg-pink-50 p-4 text-sm text-pink-800">{message}</p>}
    {data && (!data.emailConfigured || !data.deliveryEnabled) && <p className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">O envio está pausado{!data.emailConfigured ? " e o serviço de e-mail precisa ser configurado" : ""}. Os destinatários podem ser cadastrados normalmente.</p>}
    <form onSubmit={e => { e.preventDefault(); void mutate(editing ? "PATCH" : "POST", editing ? { id: editing, recipient: form } : { action: "create", recipient: form }); }} className="card mb-6 space-y-4">
      <h2 className="font-semibold">{editing ? "Editar destinatário" : "Adicionar destinatário"}</h2><div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">Nome<input className="input-field mt-1" autoComplete="off" value={form.name} required minLength={2} maxLength={100} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        <label className="text-sm">E-mail<input className="input-field mt-1" autoComplete="off" type="email" value={form.email} required maxLength={254} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      </div><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />Destinatário ativo</label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={form.types.includes("PAYMENT_CONFIRMED")} onChange={e => setForm({ ...form, types: e.target.checked ? ["PAYMENT_CONFIRMED"] : [] })} />Receber vendas com pagamento confirmado</label>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className="btn-primary">{busy ? "Salvando…" : editing ? "Salvar alterações" : "Adicionar destinatário"}</button>{editing && <button type="button" className="btn-secondary" onClick={() => { setEditing(null); setForm(blank); }}>Cancelar edição</button>}</div>
    </form>
    <div className="mb-6 grid gap-4 xl:grid-cols-2">{data?.recipients.map(recipient => <article className="card" key={recipient.id}><h2 className="font-semibold">{recipient.name}</h2><p className="text-sm text-gray-500">{recipient.email}</p><p className="mt-2 text-xs text-gray-500">{!recipient.active ? "Desativado" : recipient.emailVerifiedAt ? "Ativo · endereço confirmado" : "Aguardando confirmação"} · {recipient.types.includes("PAYMENT_CONFIRMED") ? "Vendas confirmadas" : "Sem eventos selecionados"}</p><div className="mt-4 flex flex-wrap gap-2">
      <button className="btn-secondary" disabled={busy} onClick={() => { setEditing(recipient.id); setForm({ name: recipient.name, email: recipient.email, active: recipient.active, types: recipient.types }); }}>Editar</button>
      <button className="btn-secondary" disabled={busy} onClick={() => void mutate("PATCH", { id: recipient.id, recipient: { name: recipient.name, email: recipient.email, active: !recipient.active, types: recipient.types } })}>{recipient.active ? "Desativar" : "Ativar"}</button>
      {!recipient.emailVerifiedAt && <button className="btn-secondary" disabled={busy || !recipient.active} onClick={() => void mutate("POST", { action: "resend", id: recipient.id })}>Reenviar confirmação</button>}
      <button className="btn-secondary" disabled={busy} onClick={() => void mutate("POST", { action: "revoke", id: recipient.id })}>Revogar confirmação</button>
      <button className="btn-secondary" disabled={busy || !recipient.active || !recipient.emailVerifiedAt || !data.emailConfigured || !data.deliveryEnabled} onClick={() => void mutate("POST", { action: "test", id: recipient.id })}>Enviar teste</button>
      <button className="btn-secondary text-red-600" disabled={busy} onClick={() => { if (window.confirm(`Remover ${recipient.name} dos destinatários?`)) void mutate("DELETE", { id: recipient.id }); }}>Remover</button>
    </div></article>)}</div>
    <section className="card mb-6"><h2 className="mb-2 font-semibold">Eventos do painel e push</h2><p className="mb-4 text-xs text-gray-500">Habilite cada tipo individualmente. Cada funcionário recebe somente os eventos permitidos e selecionados nas suas preferências. Os e-mails de vendas continuam exclusivos de pagamentos confirmados.</p><div className="grid gap-2 sm:grid-cols-2">{data?.settings.map(setting => <label key={setting.type} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" disabled={busy} checked={setting.enabled} onChange={e => void mutate("PATCH", { settings: [{ type: setting.type, enabled: e.target.checked }] })} />{NOTIFICATION_LABELS[setting.type]}</label>)}</div></section>
    <section className="card"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Histórico de e-mails</h2><button className="btn-secondary" disabled={busy} onClick={() => void load().catch(e => setMessage(e.message))}>Atualizar histórico</button></div><p className="mb-3 text-xs text-gray-500">“Aceito pelo provedor” confirma a submissão ao serviço de e-mail; não confirma leitura nem chegada à caixa de entrada.</p>
      <div className="space-y-3">{data?.deliveries.map(delivery => <article className="rounded-xl border border-gray-100 p-3" key={delivery.id}><p className="text-sm font-medium">{data.recipients.find(r => r.id === delivery.targetId)?.name ?? "Destinatário removido"} · {statusLabels[delivery.status] ?? delivery.status}</p><p className="text-xs text-gray-500">{new Date(delivery.createdAt).toLocaleString("pt-BR")} · {delivery.attempts} tentativa(s)</p>{delivery.lastError && <p className="mt-1 text-xs text-red-600">{delivery.lastError}</p>}</article>)}</div>
      <div className="mt-4 flex items-center justify-between"><button className="btn-secondary" disabled={page === 1 || busy} onClick={() => setPage(p => p - 1)}>Anterior</button><span className="text-xs text-gray-500">Página {page}</span><button className="btn-secondary" disabled={!data || page * 20 >= data.total || busy} onClick={() => setPage(p => p + 1)}>Próxima</button></div>
    </section>
  </div>;
}
