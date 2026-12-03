"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AdminPasswordInput from "@/components/admin/AdminPasswordInput";
import { ADMIN_PASSWORD_HINT, ADMIN_PASSWORD_MIN_LENGTH, ADMIN_PASSWORD_MAX_LENGTH, adminPasswordIssue } from "@/lib/admin-password-policy";
export default function AdminEmailConfirmation() {
  const invitationVersion = useRef(0);
  const [token, setToken] = useState(""), [kind, setKind] = useState(""), [password, setPassword] = useState(""), [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false), [done, setDone] = useState(false), [message, setMessage] = useState("");
  useEffect(() => {
    function readInvitation() {
      if (!location.hash) return;
      const params = new URLSearchParams(location.hash.slice(1));
      invitationVersion.current += 1;
      setToken(params.get("token") || ""); setKind(params.get("kind") || "");
      setPassword(""); setConfirm(""); setMessage(""); setDone(false); setBusy(false);
      history.replaceState(history.state, "", location.pathname);
    }
    readInvitation();
    window.addEventListener("hashchange", readInvitation);
    return () => window.removeEventListener("hashchange", readInvitation);
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy) return;
    if (kind === "INVITE") {
      const issue = adminPasswordIssue(password);
      if (issue) { setMessage(issue); return; }
      if (password !== confirm) { setMessage("As senhas não coincidem."); return; }
    }
    const version = invitationVersion.current;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/admin/confirm-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, kind, ...(kind === "INVITE" ? { newPassword: password, confirmPassword: confirm } : {}) }) });
      const body = await response.json();
      if (version !== invitationVersion.current) return;
      if (!response.ok) throw Error(body.error || "Não foi possível confirmar.");
      setPassword(""); setConfirm(""); setToken(""); setDone(true);
    } catch (error) { if (version === invitationVersion.current) setMessage(error instanceof Error ? error.message : "Falha de conexão."); } finally { if (version === invitationVersion.current) setBusy(false); }
  }
  return <main className="mx-auto my-10 max-w-lg rounded-2xl bg-white p-6 shadow-sm"><h1 className="text-2xl font-bold mb-4">Confirmar e-mail KA Bijoux</h1>
    {done ? <><p role="status">Endereço confirmado.{kind === "RECIPIENT" ? " Você poderá receber as notificações comerciais selecionadas. Isso não cria conta ou acesso ao painel." : kind === "INVITE" ? " Sua senha foi criada. Entre com seu e-mail e a nova senha." : " Sua senha atual foi preservada."}</p>{kind !== "RECIPIENT" && <><Link href="/admin/login" className="btn-primary mt-5 inline-flex min-h-11 items-center justify-center">Acessar painel administrativo</Link><p className="mt-4 text-sm text-gray-600">Salve o endereço https://kabijoux.com.br/admin/login nos favoritos do celular ou computador para utilização diária.</p></>}</> : <form onSubmit={submit} className="space-y-4" aria-busy={busy}><p className="text-sm text-gray-600">{kind === "RECIPIENT" ? "Confirme que deseja receber notificações comerciais neste endereço. Nenhuma conta administrativa será criada." : kind === "VERIFY" ? "Confirme que este endereço pertence a você. Sua senha não será alterada." : "Confirme seu convite criando uma senha exclusiva. Seu acesso depende das permissões concedidas pelo administrador."}</p>
      {kind === "INVITE" && <>
        <p id="invite-password-help" className="text-sm text-gray-600">{ADMIN_PASSWORD_HINT}</p>
        <div><label htmlFor="invite-password" className="mb-1 block text-sm">Criar senha</label><AdminPasswordInput id="invite-password" name="newPassword" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} minLength={ADMIN_PASSWORD_MIN_LENGTH} maxLength={ADMIN_PASSWORD_MAX_LENGTH} required aria-describedby="invite-password-help" /></div>
        <div><label htmlFor="invite-password-confirm" className="mb-1 block text-sm">Repetir senha</label><AdminPasswordInput id="invite-password-confirm" name="confirmPassword" visibilityLabel="confirmação de senha" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} minLength={ADMIN_PASSWORD_MIN_LENGTH} maxLength={ADMIN_PASSWORD_MAX_LENGTH} required aria-describedby="invite-password-help" /></div>
      </>}
      {message && <p role="alert" className="text-sm text-red-600">{message}</p>}<button className="btn-primary min-h-11" disabled={busy || !token || !["INVITE", "VERIFY", "RECIPIENT"].includes(kind)}>{busy ? "Confirmando…" : "Confirmar endereço"}</button><p className="text-xs text-gray-500">Link de uso único com validade de 24 horas. Se expirou, peça ao administrador um novo envio.</p>
    </form>}
  </main>;
}
