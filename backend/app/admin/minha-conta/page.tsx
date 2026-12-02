import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import Header from "@/components/admin/Header";
import AdminIcon from "@/components/admin/AdminIcon";
import { requireAdmin } from "@/lib/auth";
import AdminPasswordForm from "@/components/admin/AdminPasswordForm";
import AdminAccountSecurity from "@/components/admin/AdminAccountSecurity";

export const dynamic = "force-dynamic";
export default async function MyAdminAccount() {
  const token = (await cookies()).get("ka-admin-token")?.value;
  let admin;
  try { admin = await requireAdmin(new NextRequest("https://kabijoux.com.br/api/admin/me", { headers: { cookie: `ka-admin-token=${token ?? ""}` } })); }
  catch { redirect("/admin/login"); }
  return <div>
    <Header title="Minha conta" subtitle="Seu perfil e a segurança do seu acesso" />
    <section className="card mb-5 flex items-center gap-4"><span className="admin-avatar"><AdminIcon name="account" /></span><div><h2 className="font-semibold">{admin.name}</h2><p className="break-words text-sm text-gray-500">{admin.email}</p></div></section>
    <div className={admin.mustChangePassword ? "max-w-xl" : "admin-account-grid"}>
      <section className="card space-y-4"><div className="flex items-center gap-3"><span className="admin-icon-tile"><AdminIcon name="shield" /></span><div><h2 className="font-semibold">Alterar senha</h2><p className="text-xs text-gray-500">Proteja sua conta com uma senha exclusiva.</p></div></div><AdminPasswordForm required={admin.mustChangePassword} /></section>
      {!admin.mustChangePassword && <section className="card"><AdminAccountSecurity /></section>}
    </div>
    <form action="/api/auth/admin/logout" method="POST" className="mt-5"><button className="btn-secondary"><AdminIcon name="logout" />Sair do painel</button></form>
  </div>;
}
