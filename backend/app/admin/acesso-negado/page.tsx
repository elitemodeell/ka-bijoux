import Link from "next/link";
export default function AccessDeniedPage() {
  return <div className="card"><h1 className="mb-3 text-xl font-bold">Acesso não autorizado</h1><p className="mb-5 text-sm text-gray-600">Sua conta não possui permissão para este módulo. Consulte o administrador da equipe.</p><Link className="btn-secondary" href="/admin/dashboard">Voltar ao painel</Link></div>;
}
