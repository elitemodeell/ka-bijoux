"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type Access = { authenticated: boolean; state: string; allowed: boolean; available: boolean };
const messages: Record<string, string> = {
  UNVERIFIED: "Para continuar, precisamos confirmar que você tem 18 anos ou mais.",
  PENDING: "Sua verificação está em andamento. Conclua as etapas no serviço de verificação.",
  VERIFIED: "Maioridade comprovada. Abrindo sua seleção…",
  UNDERAGE: "Esta área está disponível apenas para maiores de 18 anos.",
  INCONCLUSIVE: "Não foi possível confirmar sua maioridade. Você pode tentar novamente ou falar com o atendimento.",
  EXPIRED: "Sua comprovação venceu. Faça uma nova verificação para continuar.",
  REVOKED: "O acesso a esta área está suspenso. Fale com o atendimento para solicitar uma revisão.",
};

export default function AdultAccessGate() {
  const [access, setAccess] = useState<Access | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  async function refresh() {
    const request = ++generation.current;
    const client = getSupabaseBrowserClient();
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    if (request !== generation.current) return;
    if (!token) {
      setAccess({ authenticated: false, state: "UNVERIFIED", allowed: false, available: false });
      return;
    }
    if (token) {
      const bridge = await fetch("/api/age-verification/session", { method: "POST", headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!bridge.ok) throw new Error("Entre novamente para continuar com segurança.");
    }
    const response = await fetch("/api/age-verification/status", { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: "no-store" });
    if (!response.ok) throw new Error("Não foi possível consultar seu acesso.");
    const payload = await response.json();
    if (request !== generation.current) return;
    setAccess(payload.data);
    // A verified customer reaches the neutral storefront even while products
    // remain commercially blocked. The page enforces product/media gates.
    if (payload.data.authenticated === true && payload.data.state === "VERIFIED") window.location.replace("/categoria/sex-shop");
  }
  useEffect(() => {
    let active = true;
    const update = () => { if (active) void refresh().catch(() => { if (active) setError("Não foi possível concluir sua verificação. Tente novamente."); }); };
    update();
    const { data } = getSupabaseBrowserClient().auth.onAuthStateChange(() => {
      ++generation.current;
      setAccess(null);
      // Leave the Supabase callback before requesting/refreshing its session.
      setTimeout(update, 0);
    });
    const foreground = () => { if (document.visibilityState === "visible") update(); };
    document.addEventListener("visibilitychange", foreground);
    window.addEventListener("pageshow", update);
    return () => { active = false; ++generation.current; data.subscription.unsubscribe(); document.removeEventListener("visibilitychange", foreground); window.removeEventListener("pageshow", update); };
  }, []);
  useEffect(() => {
    if (access?.state !== "PENDING") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = () => { timer = setTimeout(() => { void refresh().catch(() => setError("Não foi possível concluir sua verificação. Tente novamente.")).finally(() => { if (active) poll(); }); }, 5000); };
    poll();
    return () => { active = false; clearTimeout(timer); };
  }, [access?.state]);
  async function start() {
    setBusy(true); setError("");
    try {
      const { data } = await getSupabaseBrowserClient().auth.getSession();
      if (!data.session) throw new Error("Entre na sua conta para continuar.");
      const response = await fetch("/api/age-verification/start", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Verificação indisponível.");
      // URL is validated against the contracted provider's exact origin on the server.
      if (payload.data.verificationUrl) {
        const destination = new URL(payload.data.verificationUrl);
        if (destination.origin !== "https://verify.didit.me" || destination.username || destination.password || destination.search || destination.hash || !/^\/(?:pt(?:-BR)?\/)?session\/(?:[A-Za-z0-9_-]{12}|[0-9a-f-]{36})\/?$/.test(destination.pathname)) throw new Error("Destino inválido.");
        window.location.assign(destination.href);
      } else await refresh();
    } catch { setError("Não foi possível concluir sua verificação. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-gradient-to-b from-pink-50 via-white to-white px-4 pb-16 pt-48 md:pt-28">
    <section className="mx-auto max-w-md rounded-[32px] border border-pink-100 bg-white p-6 shadow-[0_24px_80px_rgba(236,72,153,0.12)] sm:p-8" aria-labelledby="adult-access-title">
      <span className="mb-4 inline-flex rounded-full bg-pink-50 px-3 py-1 text-sm font-bold text-pink-700">18+ · Acesso restrito</span>
      <h1 id="adult-access-title" className="font-playfair text-3xl font-bold text-gray-900">Sex Shop +18</h1>
      <p className="mt-3 text-sm text-gray-600">Um espaço exclusivo para maiores de 18 anos.</p>
      <h2 className="mt-5 text-lg font-bold text-pink-900">{!access ? "Consultando seu acesso…" : access.state === "VERIFIED" ? "Maioridade comprovada" : "Confirme sua maioridade"}</h2>
      <p className="mt-4 text-sm leading-relaxed text-gray-600" aria-live="polite">{access ? messages[access.state] ?? messages.UNVERIFIED : "Consultando seu acesso…"}</p>
      {access && !access.authenticated && <Link href="/entrar?next=/maioridade" className="mt-6 inline-flex rounded-full bg-pink-500 px-6 py-3 text-sm font-bold text-white">Entrar na minha conta</Link>}
      {access?.authenticated && access.available && !["UNDERAGE", "REVOKED", "VERIFIED"].includes(access.state) && <button disabled={busy} onClick={() => void start()} className="mt-6 rounded-full bg-pink-500 px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Aguarde…" : access.state === "PENDING" ? "Continuar verificação" : "Verificar minha idade"}</button>}
      {access?.authenticated && !access.available && <p className="mt-5 text-sm text-gray-600">Não foi possível concluir sua verificação. Tente novamente.</p>}
      {access?.state === "PENDING" && <button onClick={() => void refresh().catch(() => setError("Não foi possível atualizar."))} className="mt-4 block text-sm font-bold text-pink-700">Atualizar verificação</button>}
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      <p className="mt-6 text-xs leading-relaxed text-gray-500">A Didit verifica seu documento e sua selfie. A KA Bijoux guarda somente o resultado e a validade da comprovação. Não envie documentos ou selfies pelo atendimento. <Link href="/privacidade" className="underline">Detalhes de privacidade e retenção.</Link></p>
      <Link href="/" className="mt-6 block text-sm font-semibold text-pink-700">Voltar para a loja</Link>
    </section>
  </main>;
}
