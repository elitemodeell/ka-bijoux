"use client";
import { useState, useRef } from "react";
import Link from "next/link";

export default function RecoverAdminPassword() {
  const [email, setEmail] = useState(""), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState("");
  const submitting = useRef(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (submitting.current) return; submitting.current = true; setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/auth/admin/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }), signal: AbortSignal.timeout(20000) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Não foi possível solicitar o link."); return; }
      setMessage(result.data.message);
    } catch { setError("Não foi possível conectar. Tente novamente."); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <main className="flex min-h-dvh items-center justify-center bg-pink-50/50 p-4"><div className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-sm">
    <h1 className="text-2xl font-bold">Recuperar senha do painel</h1><p className="text-sm text-gray-600">Informe o e-mail da sua conta administrativa. Esse acesso é separado da conta de cliente e dos destinatários de vendas.</p>
    <form onSubmit={submit} className="space-y-4"><label htmlFor="recovery-email" className="block text-sm font-medium">E-mail administrativo</label><input id="recovery-email" type="email" required maxLength={254} autoComplete="username" autoCapitalize="none" value={email} onChange={e => setEmail(e.target.value)} className="input-field" /><button disabled={busy} className="btn-primary min-h-11 w-full">{busy ? "Solicitando…" : "Enviar link de recuperação"}</button></form>
    {message && <p role="status" className="rounded-xl bg-pink-50 p-3 text-sm">{message} O link expira em 30 minutos. Se não chegar, aguarde alguns minutos e solicite novamente.</p>}{error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <Link href="/admin/login" className="inline-flex min-h-11 items-center text-sm text-pink-600">Voltar para entrar</Link>
  </div></main>;
}
