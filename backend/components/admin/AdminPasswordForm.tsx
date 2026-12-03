"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import AdminPasswordInput from "@/components/admin/AdminPasswordInput";
import { ADMIN_PASSWORD_HINT, ADMIN_PASSWORD_MIN_LENGTH, ADMIN_PASSWORD_MAX_LENGTH, adminPasswordIssue } from "@/lib/admin-password-policy";

export default function AdminPasswordForm({ token, required = false }: { token?: string; required?: boolean }) {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirmPassword, setConfirm] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(false);
  const submitting = useRef(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    const issue = adminPasswordIssue(newPassword);
    if (issue) { setError(issue); return; }
    if (newPassword !== confirmPassword) { setError("As senhas não coincidem."); return; }
    submitting.current = true; setBusy(true); setError("");
    try {
      const response = await fetch(token ? "/api/auth/admin/reset-password" : "/api/admin/account/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(token ? { token } : { currentPassword }), newPassword, confirmPassword }), signal: AbortSignal.timeout(20000) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Não foi possível alterar a senha."); return; }
      setCurrent(""); setNew(""); setConfirm(""); setDone(true);
    } catch { setError("Não foi possível conectar. Tente novamente."); }
    finally { setBusy(false); submitting.current = false; }
  }
  if (done) return <div role="status" className="space-y-4"><p>Senha atualizada. As sessões anteriores foram encerradas.</p><Link href="/admin/login" className="btn-primary inline-flex min-h-11 items-center">Entrar com a nova senha</Link></div>;
  return <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
    {required && <p className="rounded-xl border border-pink-200 bg-pink-50 p-4 text-sm">Sua senha é temporária. Defina uma senha pessoal antes de acessar o painel.</p>}
    <p id="admin-password-help" className="text-sm text-gray-600">{ADMIN_PASSWORD_HINT}</p>
    {!token && <div><label htmlFor="current-password" className="mb-1 block text-sm font-medium">{required ? "Senha temporária atual" : "Senha atual"}</label><AdminPasswordInput id="current-password" name="currentPassword" autoComplete="current-password" visibilityLabel="senha atual" required maxLength={256} value={currentPassword} onChange={e => setCurrent(e.target.value)} /></div>}
    <div><label htmlFor="new-password" className="mb-1 block text-sm font-medium">Nova senha</label><AdminPasswordInput id="new-password" name="newPassword" autoComplete="new-password" visibilityLabel="nova senha" required minLength={ADMIN_PASSWORD_MIN_LENGTH} maxLength={ADMIN_PASSWORD_MAX_LENGTH} value={newPassword} onChange={e => setNew(e.target.value)} aria-describedby="admin-password-help" /></div>
    <div><label htmlFor="confirm-password" className="mb-1 block text-sm font-medium">Confirmar nova senha</label><AdminPasswordInput id="confirm-password" name="confirmPassword" autoComplete="new-password" visibilityLabel="confirmação de senha" required minLength={ADMIN_PASSWORD_MIN_LENGTH} maxLength={ADMIN_PASSWORD_MAX_LENGTH} value={confirmPassword} onChange={e => setConfirm(e.target.value)} aria-describedby="admin-password-help" /></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <p className="text-xs text-gray-500">A alteração encerra suas sessões nos outros dispositivos. Push deverá ser autorizado novamente após entrar.</p>
    <button type="submit" disabled={busy} className="btn-primary min-h-11 w-full">{busy ? "Salvando…" : "Salvar nova senha"}</button>
  </form>;
}
