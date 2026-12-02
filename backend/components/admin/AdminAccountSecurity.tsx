"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type Status = { verified: boolean; transition: boolean; mfaEnabled: boolean; recoveryCodesRemaining: number; mfaAvailable: boolean };
export default function AdminAccountSecurity() {
  const [status, setStatus] = useState<Status | null>(null), [password, setPassword] = useState(""), [code, setCode] = useState("");
  const [setup, setSetup] = useState<{secret: string; uri: string} | null>(null), [codes, setCodes] = useState<string[]>([]);
  const [message, setMessage] = useState(""), [busy, setBusy] = useState(false), [loginRequired, setLoginRequired] = useState(false);
  useEffect(() => { const controller = new AbortController(); void fetch("/api/admin/account/security", { cache: "no-store", signal: controller.signal }).then(async r => { const b = await r.json(); if (!r.ok) throw Error(b.error); setStatus(b.data); }).catch(e => { if (!controller.signal.aborted) setMessage(e.message); }); return () => controller.abort(); }, []);
  async function act(action: string) {
    if (busy) return; setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/account/security", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, currentPassword: password, ...(code ? { code } : {}) }) });
      const body = await response.json(); if (!response.ok) throw Error(body.error || "Não foi possível concluir.");
      if (body.data.secret) setSetup(body.data);
      else if (body.data.loginRequired) { setCodes(body.data.recoveryCodes || []); setSetup(null); setPassword(""); setCode(""); setLoginRequired(true); }
      else setMessage("Confirmação enviada ao e-mail cadastrado. Validade: 24 horas.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha de conexão."); } finally { setBusy(false); }
  }
  return <section className="space-y-4 border-t pt-5"><h2 className="text-lg font-semibold">E-mail e autenticação em dois fatores</h2>
    {message && <p role="status" className="text-sm text-pink-700">{message}</p>}
    {loginRequired ? <><p>Alteração salva. Entre novamente para continuar.</p>{codes.length > 0 && <div><p className="text-sm font-semibold">Guarde estes códigos em um gerenciador de senhas. Cada código funciona uma única vez; não serão exibidos novamente.</p><ul className="my-3 space-y-1">{codes.map(item => <li className="break-all font-mono text-xs" key={item}>{item}</li>)}</ul></div>}<Link href="/admin/login" className="btn-primary inline-flex">Já guardei · Entrar novamente</Link></> : status && <>
      <p className="text-sm">E-mail: {status.verified ? "confirmado" : status.transition ? "confirmação pendente · conta principal em transição protegida" : "aguardando confirmação"}.</p>
      <p className="text-sm">Autenticador: {status.mfaEnabled ? `ativo · ${status.recoveryCodesRemaining} códigos de recuperação restantes` : "não ativado"}.</p>
      <label className="block text-sm">Senha atual para confirmar alterações<input className="input-field mt-1" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      {!status.verified && <button className="btn-secondary" disabled={busy || !password} onClick={() => void act("verify-email")}>Confirmar meu e-mail</button>}
      {!status.mfaAvailable ? <p className="text-sm text-amber-700">Autenticador aguardando configuração segura no servidor.</p> : <>
        {!status.mfaEnabled && !setup && <button className="btn-secondary" disabled={busy || !password} onClick={() => void act("setup")}>Configurar aplicativo autenticador</button>}
        {setup && <div className="space-y-3 rounded-xl bg-pink-50 p-4"><p className="text-sm">No Google Authenticator, Microsoft Authenticator ou equivalente, adicione uma chave de configuração: conta KA Bijoux, tipo baseado em tempo. Não compartilhe esta chave.</p><p className="break-all font-mono text-sm">{setup.secret}</p><a href={setup.uri} className="text-sm text-pink-600">Abrir no aplicativo autenticador</a></div>}
        {(setup || status.mfaEnabled) && <label className="block text-sm">Código do autenticador{status.mfaEnabled && " ou de recuperação"}<input className="input-field mt-1" autoComplete="one-time-code" value={code} maxLength={36} onChange={e => setCode(e.target.value)} /></label>}
        {setup && <button className="btn-primary" disabled={busy || !password || !code} onClick={() => void act("enable")}>Ativar e gerar códigos de recuperação</button>}
        {status.mfaEnabled && <div className="flex flex-wrap gap-2"><button className="btn-secondary" disabled={busy || !password || !code} onClick={() => { if (window.confirm("Substituir todos os códigos de recuperação anteriores?")) void act("recovery-codes"); }}>Gerar novos códigos</button><button className="btn-secondary" disabled={busy || !password || !code} onClick={() => { if (window.confirm("Desativar a proteção por autenticador?")) void act("disable"); }}>Desativar autenticador</button></div>}
      </>}
    </>}
  </section>;
}
