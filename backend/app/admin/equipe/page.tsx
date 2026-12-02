"use client";

import { useCallback, useEffect, useState } from "react";
import Header from "@/components/admin/Header";
import { defaultPermissions } from "@/lib/admin-permissions";

type Member = { id: string; name: string; email: string; role: string; permissions: string[]; active: boolean; lastLoginAt?: string; invitedAt?: string; emailVerifiedAt?: string; emailVerificationRequired: boolean };
const labels: Record<string, string> = {
  "notifications.view": "Central de notificações e push",
  "dashboard.view": "Dashboard", "orders.view": "Consultar pedidos", "orders.update_status": "Atualizar etapas dos pedidos",
  "customers.view": "Consultar clientes", "products.view": "Consultar produtos", "products.manage": "Gerenciar produtos e preços",
  "catalog.manage": "Fotos, categorias, banners e vitrine", "inventory.view": "Consultar estoque", "inventory.adjust": "Ajustar estoque",
  "reports.view": "Relatórios", "financial.view": "Valores e pagamentos", "refunds.manage": "Estornos",
  "settings.manage": "Configurações técnicas", "integrations.manage": "Integrações", "team.manage": "Equipe e permissões", "audit.view": "Auditoria",
};

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [available, setAvailable] = useState<string[]>([]);
  const [selected, setSelected] = useState<Member | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "EMPLOYEE", permissions: defaultPermissions("EMPLOYEE") as string[] });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/team", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error);
    setMembers(body.data.members); setAvailable(body.data.availablePermissions);
  }, []);
  useEffect(() => { void load().catch(() => setMessage("Não foi possível carregar a equipe.")); }, [load]);

  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    const response = await fetch("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const body = await response.json(); setBusy(false);
    if (!response.ok) return setMessage(body.error);
    setMessage(body.data.warning);
    setForm({ name: "", email: "", role: "EMPLOYEE", permissions: defaultPermissions("EMPLOYEE") }); await load();
  }

  async function update(member: Member, changes: Record<string, unknown>) {
    setBusy(true); setMessage("");
    const response = await fetch(`/api/admin/team/${member.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) });
    const body = await response.json(); setBusy(false);
    if (!response.ok) return setMessage(body.error);
    setMessage(body.data.warning);
    setSelected(null); await load();
  }

  const permissionGrid = (values: string[], change: (next: string[]) => void) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {available.map((permission) => <label key={permission} className="flex min-h-11 items-center gap-2 rounded-xl border border-gray-100 px-3 text-sm">
        <input type="checkbox" checked={values.includes(permission)} onChange={(event) => change(event.target.checked ? [...values, permission] : values.filter((item) => item !== permission))} />
        {labels[permission] ?? permission}
      </label>)}
    </div>
  );

  return <div>
    <Header title="Equipe e Permissões" subtitle="Contas individuais, menor privilégio e revogação imediata" />
    {message && <div role="status" className="mb-5 rounded-xl border border-pink-200 bg-pink-50 p-3 text-sm text-pink-800">{message}</div>}
    <form onSubmit={create} className="card mb-6 space-y-4">
      <h2 className="font-semibold">Cadastrar funcionário</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <input className="input-field" placeholder="Nome completo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="input-field" type="email" placeholder="E-mail individual" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, permissions: defaultPermissions(e.target.value) })}><option value="EMPLOYEE">Funcionário</option><option value="MANAGER">Gestor</option></select>
      </div>
      <details><summary className="cursor-pointer py-2 text-sm font-medium text-pink-600">Personalizar permissões</summary>{permissionGrid(form.permissions, (permissions) => setForm({ ...form, permissions }))}</details>
      <button className="btn-primary" disabled={busy}>{busy ? "Salvando..." : "Criar conta individual"}</button>
    </form>
    <div className="grid gap-4 lg:grid-cols-2">{members.map((member) => <article key={member.id} className="card">
      <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{member.name}</h2><p className="text-sm text-gray-500">{member.email}</p></div><span className="rounded-full bg-gray-100 px-2 py-1 text-xs">{!member.active ? "Desativado" : member.emailVerifiedAt ? "Ativo" : !member.emailVerificationRequired ? "Principal · confirmação pendente" : "Aguardando confirmação"}</span></div>
      <p className="mt-3 text-xs text-gray-500">{member.role === "SUPER_ADMIN" || member.role === "ADMIN" ? "Superadministrador" : member.role === "MANAGER" ? "Gestor" : "Funcionário"} · Último acesso: {member.lastLoginAt ? new Date(member.lastLoginAt).toLocaleString("pt-BR") : "Nunca"}</p>
      {!(["SUPER_ADMIN", "ADMIN"].includes(member.role)) && <div className="mt-4 flex flex-wrap gap-2"><button className="btn-secondary" onClick={() => setSelected(member)}>Permissões / e-mail</button><button className="btn-secondary" disabled={busy} onClick={() => void update(member, { active: !member.active })}>{member.active ? "Desativar" : "Ativar"}</button><button className="btn-secondary" disabled={busy} onClick={() => void update(member, { revokeSessions: true })}>Revogar sessões</button>{member.emailVerifiedAt ? <button className="btn-secondary" disabled={busy} onClick={() => void update(member, { resetPassword: true })}>Enviar recuperação de senha</button> : <><button className="btn-secondary" disabled={busy || !member.active} onClick={() => void update(member, { resendInvite: true })}>Reenviar convite</button><button className="btn-secondary" disabled={busy} onClick={() => void update(member, { revokeInvite: true })}>Revogar convite</button></>}</div>}
    </article>)}</div>
    {selected && <dialog open className="fixed inset-0 z-50 m-auto max-h-[90dvh] w-[min(94vw,700px)] overflow-auto rounded-2xl border-0 p-5 shadow-2xl"><h2 className="mb-4 text-lg font-semibold">Permissões de {selected.name}</h2><label className="block mb-4 text-sm">E-mail individual<input className="input-field mt-1" type="email" value={selected.email} onChange={e => setSelected({ ...selected, email: e.target.value })} /><span className="text-xs text-gray-500">Alterar o endereço bloqueia o acesso até nova confirmação.</span></label>{permissionGrid(selected.permissions, (permissions) => setSelected({ ...selected, permissions }))}<div className="mt-5 flex gap-2"><button className="btn-primary" disabled={busy} onClick={() => void update(selected, { email: selected.email, role: selected.role, permissions: selected.permissions })}>Salvar e revogar sessões</button><button className="btn-secondary" onClick={() => setSelected(null)}>Cancelar</button></div></dialog>}
  </div>;
}
