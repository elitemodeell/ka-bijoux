"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
export default function AdminEmailConfirmation() {
  const once = useRef(false);
  const [token, setToken] = useState(""), [kind, setKind] = useState(""), [password, setPassword] = useState(""), [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false), [done, setDone] = useState(false), [message, setMessage] = useState("");
  useEffect(() => { if (once.current) return; once.current = true; const params = new URLSearchParams(location.hash.slice(1)); setToken(params.get("token") || ""); setKind(params.get("kind") || ""); history.replaceState(null, "", location.pathname); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy) return; setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/admin/confirm-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, kind, ...(kind === "INVITE" ? { newPassword: password, confirmPassword: confirm } : {}) }) });
      const body = await response.json(); if (!response.ok) throw Error(body.error || "Não foi possível confirmar.");
      setPassword(""); setConfirm(""); setToken(""); setDone(true);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha de conexão."); } finally { setBusy(false); }
  }
  return <main className="mx-auto my-10 max-w-lg rounded-2xl bg-white p-6 shadow-sm"><h1 className="text-2xl font-bold mb-4">Confirmar e-mail KA Bijoux</h1>
    {done ? <><p role="status">Endereço confirmado.{kind === "RECIPIENT" ? " Você poderá receber as notificações comerciais selecionadas. Isso não cria conta ou acesso ao painel." : kind === "INVITE" ? " Sua senha foi criada. Entre com seu e-mail e a nova senha." : " Sua senha atual foi preservada."}</p>{kind !== "RECIPIENT" && <><Link href="/admin/login" className="btn-primary mt-5 inline-flex min-h-11 items-center justify-center">Acessar painel administrativo</Link><p className="mt-4 text-sm text-gray-600">Salve o endereço https://kabijoux.com.br/admin/login nos favoritos do celular ou computador para utilização diária.</p></>}</> : <form onSubmit={submit} className="space-y-4"><p className="text-sm text-gray-600">{kind === "RECIPIENT" ? "Confirme que deseja receber notificações comerciais neste endereço. Nenhuma conta administrativa será criada." : kind === "VERIFY" ? "Confirme que este endereço pertence a você. Sua senha não será alterada." : "Confirme seu convite criando uma senha exclusiva. Seu acesso depende das permissões concedidas pelo administrador."}</p>
      {kind === "INVITE" && <><label className="block text-sm">Criar senha (12 a 72 caracteres)<input type="password" autoComplete="new-password" className="input-field mt-1" value={password} onChange={e => setPassword(e.target.value)} minLength={12} maxLength={72} required /></label><label className="block text-sm">Repetir senha<input type="password" autoComplete="new-password" className="input-field mt-1" value={confirm} onChange={e => setConfirm(e.target.value)} required maxLength={72} /></label></>}
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}<button className="btn-primary" disabled={busy || !token || !["INVITE", "VERIFY", "RECIPIENT"].includes(kind)}>{busy ? "Confirmando…" : "Confirmar endereço"}</button><p className="text-xs text-gray-500">Link de uso único com validade de 24 horas. Se expirou, peça ao administrador um novo envio.</p>
    </form>}
  </main>;
}
