"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { NOTIFICATION_LABELS, type AdminNotificationType, type NotificationSummary } from "@/lib/admin-notification-types";

type Notice = { id: string; type: AdminNotificationType; orderId?: string; readAt?: string; createdAt: string; summary: NotificationSummary };
type Session = { id: string; name: string; role: string; permissions: string[] };
type Preference = { soundEnabled: boolean; pushEnabled: boolean; types: string[] };
type State = {
  admin: Session | null; items: Notice[]; unread: number; counters: Record<string, number>;
  preference: Preference; availableTypes: AdminNotificationType[]; publicPushKey: string | null;
  connected: boolean; error: string; loading: boolean; nextCursor: string | null;
  refresh: () => Promise<void>; loadHistory: (type: string, more?: boolean) => Promise<void>;
  read: (id?: string) => Promise<void>; savePreference: (changes: Partial<Preference>) => Promise<void>;
};
const Context = createContext<State | null>(null);
export function useAdminNotifications() { return useContext(Context); }

async function request(path: string, options?: RequestInit) {
  const response = await fetch(path, { cache: "no-store", ...options });
  if (response.status === 401) { window.location.assign("/admin/login"); throw new Error("Session expired"); }
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Não foi possível carregar as notificações.");
  return body.data;
}

export function AdminNotificationProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Session | null>(null);
  const [items, setItems] = useState<Notice[]>([]), [unread, setUnread] = useState(0);
  const [counters, setCounters] = useState<Record<string, number>>({});
  const [preference, setPreference] = useState<Preference>({ soundEnabled: false, pushEnabled: false, types: [] });
  const [availableTypes, setAvailableTypes] = useState<AdminNotificationType[]>([]);
  const [publicPushKey, setPublicPushKey] = useState<string | null>(null);
  const [connected, setConnected] = useState(false), [error, setError] = useState(""), [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const sound = useRef(false), seen = useRef<Set<string> | null>(null), audio = useRef<AudioContext | null>(null);
  const filter = useRef(""), cursor = useRef<string | null>(null), activeRequest = useRef<AbortController | null>(null);

  useEffect(() => { sound.current = preference.soundEnabled; }, [preference.soundEnabled]);
  useEffect(() => {
    const unlock = () => { if (!audio.current && sound.current) { audio.current = new AudioContext(); void audio.current.resume(); } };
    window.addEventListener("pointerdown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); void audio.current?.close(); };
  }, []);

  const loadHistory = useCallback(async (type: string, more = false) => {
    activeRequest.current?.abort();
    const controller = new AbortController(); activeRequest.current = controller;
    setLoading(true);
    try {
      const query = new URLSearchParams({ ...(type ? { type } : {}), ...(more && cursor.current ? { cursor: cursor.current } : {}) });
      const data = await request(`/api/admin/notifications?${query}`, { signal: controller.signal });
      const incoming = data.items as Notice[];
      if (seen.current && !more && !type && sound.current && document.visibilityState === "visible") {
        const newest = incoming.find(item => !seen.current!.has(item.id) && !item.readAt);
        if (newest && admin) {
          try {
            const key = `ka-admin-alert:${admin.id}`;
            const previous: string[] = JSON.parse(localStorage.getItem(key) ?? "[]");
            if (!previous.includes(newest.id)) {
              localStorage.setItem(key, JSON.stringify([newest.id, ...previous].slice(0, 100)));
              const ctx = audio.current;
              if (ctx?.state === "running") { const tone = ctx.createOscillator(), gain = ctx.createGain(); tone.connect(gain); gain.connect(ctx.destination); gain.gain.value = 0.06; tone.frequency.value = 880; tone.start(); tone.stop(ctx.currentTime + 0.18); }
            }
          } catch { /* Storage/audio may be blocked by the browser. */ }
        }
      }
      if (!type && !more) seen.current = new Set(incoming.map(item => item.id));
      filter.current = type; cursor.current = data.nextCursor;
      setItems(previous => more ? [...previous, ...incoming.filter(item => !previous.some(old => old.id === item.id))].slice(-200) : incoming);
      setUnread(data.unread); setCounters(data.counters); setNextCursor(data.nextCursor); setError("");
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Falha de conexão."); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }, [admin]);
  const refresh = useCallback(() => loadHistory(filter.current), [loadHistory]);

  useEffect(() => {
    let disposed = false;
    request("/api/admin/me").then(data => { if (!disposed) { if (data.mustChangePassword) { if (window.location.pathname !== "/admin/minha-conta") window.location.assign("/admin/minha-conta"); else setAdmin({ ...data, permissions: [] }); return; } setAdmin(data); } }).catch(() => { if (!disposed) setError("Não foi possível verificar sua sessão."); });
    return () => { disposed = true; activeRequest.current?.abort(); };
  }, []);

  useEffect(() => {
    if (!admin?.permissions.includes("notifications.view")) return;
    let disposed = false, timer: ReturnType<typeof setTimeout>, debounce: ReturnType<typeof setTimeout>;
    let disconnect: (() => Promise<void>) | undefined;
    const update = () => { clearTimeout(debounce); debounce = setTimeout(() => { if (!disposed && document.visibilityState === "visible") void refresh(); }, 200); };
    const connect = async () => {
      try {
        await disconnect?.();
        const ticket = await request("/api/admin/notifications/realtime", { method: "POST" });
        if (disposed || !ticket.configured) return;
        const { createClient } = await import("@supabase/supabase-js");
        if (disposed) return;
        const client = createClient(ticket.url, ticket.anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
        const channel = client.channel(ticket.topic, { config: { private: true } }).on("broadcast", { event: "notifications_changed" }, update);
        disconnect = async () => { await client.removeChannel(channel); client.realtime.disconnect(); };
        channel.subscribe(status => { if (!disposed) { setConnected(status === "SUBSCRIBED"); if (status === "SUBSCRIBED") update(); } });
        timer = setTimeout(() => { if (!disposed) void connect(); }, 8 * 60_000);
      } catch { if (!disposed) { setConnected(false); setError("Conexão em tempo real interrompida. Tentando reconectar."); timer = setTimeout(() => void connect(), 30_000); } }
    };
    request("/api/admin/notifications/preferences").then(data => { if (!disposed) { setPreference(data.preference); setAvailableTypes(data.availableTypes); setPublicPushKey(data.publicPushKey); } }).catch(() => undefined);
    void refresh(); void connect();
    const focus = () => { if (document.visibilityState === "visible") { update(); } };
    document.addEventListener("visibilitychange", focus); window.addEventListener("online", focus);
    return () => { disposed = true; clearTimeout(timer); clearTimeout(debounce); void disconnect?.(); document.removeEventListener("visibilitychange", focus); window.removeEventListener("online", focus); };
  }, [admin, refresh]);

  async function read(id?: string) { await request("/api/admin/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(id ? { id } : { all: true }) }); await refresh(); }
  async function savePreference(changes: Partial<Preference>) { const updated = await request("/api/admin/notifications/preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) }); setPreference(updated); }
  return <Context.Provider value={{ admin, items, unread, counters, preference, availableTypes, publicPushKey, connected, error, loading, nextCursor, refresh, loadHistory, read, savePreference }}>{children}</Context.Provider>;
}

export function NotificationBell({ inline = false }: { inline?: boolean } = {}) {
  const state = useAdminNotifications();
  const [open, setOpen] = useState(false), [type, setType] = useState(""), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); if (!open && dialog.current?.open) dialog.current.close(); }, [open]);
  if (!state?.admin?.permissions.includes("notifications.view")) return null;
  async function perform(work: () => Promise<void>) { if (busy) return; setBusy(true); setMessage(""); try { await work(); } catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível concluir."); } finally { setBusy(false); } }
  async function togglePush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Este navegador não oferece push. No iPhone, adicione o painel à Tela de Início e abra por lá.");
    const registration = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin/" });
    // Wait for the scoped worker rather than a different site's ready registration.
    if (!registration.active) await new Promise<void>(resolve => {
      const worker = registration.installing ?? registration.waiting;
      if (!worker) return resolve();
      worker.addEventListener("statechange", () => { if (worker.state === "activated") resolve(); });
    });
    const current = await registration.pushManager.getSubscription();
    if (current) {
      await request("/api/admin/notifications/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: current.endpoint }) });
      await current.unsubscribe(); setMessage("Push desativado neste dispositivo."); return;
    }
    if (!state!.publicPushKey) throw new Error("Push aguarda configuração pelo administrador.");
    if (await Notification.requestPermission() !== "granted") throw new Error("Notificações não autorizadas no navegador.");
    const key = Uint8Array.from(atob(state!.publicPushKey.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const json = subscription.toJSON();
    await request("/api/admin/notifications/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }) });
    await state!.savePreference({ pushEnabled: true }); setMessage("Push ativado neste dispositivo.");
  }
  const content = <>
      <div className="sticky top-0 z-10 border-b bg-white p-4"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Notificações <span className="text-[#FF4D6D]">{state.unread}</span></h2>{!inline && <button className="min-h-11 px-3" onClick={() => setOpen(false)} aria-label="Fechar notificações">✕</button>}</div>
        <p className="text-xs text-gray-500">{state.connected ? "Conectado em tempo real" : "Reconectando ao tempo real…"}</p>
        <div className="mt-3 flex gap-2"><select aria-label="Filtrar notificações" className="input-field min-w-0 flex-1" value={type} onChange={e => { setType(e.target.value); void state.loadHistory(e.target.value); }}><option value="">Todos os tipos</option>{state.availableTypes.map(item => <option key={item} value={item}>{NOTIFICATION_LABELS[item]}</option>)}</select><button className="btn-secondary text-xs" disabled={busy} onClick={() => void perform(() => state.read())}>Ler todas</button></div>
      </div>
      <div className="p-4">
        {(message || state.error) && <p role="status" className="mb-3 rounded-xl bg-pink-50 p-3 text-sm">{message || state.error}</p>}
        {!state.items.length && <p className="py-8 text-center text-gray-500">{state.loading ? "Carregando…" : "Nenhuma notificação por aqui."}</p>}
        <div className="space-y-3">{state.items.map(item => <article key={item.id} className={`rounded-xl border p-3 ${item.readAt ? "border-gray-100" : "border-pink-200 bg-pink-50/50"}`}>
          <p className="text-sm font-semibold">{NOTIFICATION_LABELS[item.type]}</p><p className="mt-1 text-sm">{item.summary.orderNumber ?? item.summary.label}</p>
          <p className="mt-1 text-xs text-gray-600">{item.summary.quantity != null ? `${item.summary.quantity} produtos · ` : ""}{item.summary.total != null ? `${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(item.summary.total))} · ` : ""}{item.summary.paymentStatus === "PAGO" ? "Pagamento confirmado" : item.summary.paymentStatus ? `Pagamento: ${item.summary.paymentStatus}` : ""}</p>
          <time className="mt-1 block text-xs text-gray-500">{new Date(item.createdAt).toLocaleString("pt-BR")}</time><div className="mt-2 flex items-center gap-3">{item.orderId && <Link prefetch={false} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#FF4D6D]" href={`/admin/pedidos/${item.orderId}`} onClick={() => { void perform(() => state.read(item.id)); setOpen(false); }}>Abrir pedido</Link>}{!item.readAt && <button disabled={busy} className="min-h-11 text-xs text-gray-600" onClick={() => void perform(() => state.read(item.id))}>Marcar como lida</button>}</div>
        </article>)}</div>
        {state.nextCursor && <button disabled={state.loading} className="btn-secondary mt-4 w-full" onClick={() => void state.loadHistory(type, true)}>{state.loading ? "Carregando…" : "Mais notificações"}</button>}
        <fieldset className="mt-5 space-y-3 border-t pt-4"><legend className="text-sm font-semibold">Minhas preferências</legend>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={state.preference.soundEnabled} disabled={busy} onChange={e => void perform(() => state.savePreference({ soundEnabled: e.target.checked }))} />Alerta sonoro (com o painel aberto)</label>
          <button disabled={busy} className="btn-secondary w-full text-sm" onClick={() => void perform(togglePush)}>Ativar / desativar push neste dispositivo</button>
          <p className="text-xs text-gray-500">No iPhone/iPad: iOS 16.4 ou posterior, painel adicionado à Tela de Início e permissão concedida. A entrega depende do navegador e do sistema.</p>
          <details><summary className="min-h-11 cursor-pointer py-2 text-sm">Eventos que desejo receber</summary>{state.availableTypes.map(event => <label key={event} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" disabled={busy} checked={state.preference.types.includes(event)} onChange={e => void perform(() => state.savePreference({ types: e.target.checked ? [...state.preference.types, event] : state.preference.types.filter(type => type !== event) }))} />{NOTIFICATION_LABELS[event]}</label>)}</details>
        </fieldset>
      </div>
  </>;
  if (inline) return <section className="card p-0 overflow-hidden">{content}</section>;
  return <>
    <button ref={trigger} type="button" aria-label={`Notificações: ${state.unread} não lidas`} aria-haspopup="dialog" onClick={() => setOpen(true)} className="relative flex h-11 min-w-11 items-center justify-center rounded-xl border border-pink-100 bg-white text-[#FF4D6D]">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
      {state.unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#FF4D6D] px-1.5 text-xs font-bold text-white">{state.unread > 99 ? "99+" : state.unread}</span>}
    </button>
    <dialog ref={dialog} onCancel={() => setOpen(false)} onClose={() => { setOpen(false); trigger.current?.focus(); }} className="admin-shell m-auto max-h-[90dvh] w-[min(95vw,480px)] rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-black/40">{content}</dialog>
  </>;
}

export function LiveOrderCounters() {
  const state = useAdminNotifications();
  if (!state?.admin?.permissions.includes("orders.view")) return null;
  const statuses = [["CRIADO", "Novos"], ["AGUARDANDO_PAGAMENTO", "Aguardando pagamento"], ["PAGAMENTO_APROVADO", "Aguardando separação"], ["EM_SEPARACAO", "Em separação"], ["SAIU_PARA_ENTREGA", "Em entrega"], ["ENTREGUE", "Concluídos"]];
  return <section aria-label="Pedidos em tempo real" aria-live="polite" className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{statuses.map(([status, label]) => <Link key={status} href={`/admin/pedidos?status=${status}`} className="rounded-xl border border-pink-100 bg-white p-3"><span className="block text-xs text-gray-500">{label}</span><strong className="text-xl text-[#FF4D6D]">{state.counters[status] ?? 0}</strong></Link>)}</section>;
}
