import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import AdminPasswordForm from "@/components/admin/AdminPasswordForm";
import AdminAccountSecurity from "@/components/admin/AdminAccountSecurity";

export const dynamic = "force-dynamic";
export default async function MyAdminAccount() {
  const token = (await cookies()).get("ka-admin-token")?.value;
  let admin;
  try { admin = await requireAdmin(new NextRequest("https://kabijoux.com.br/api/admin/me", { headers: { cookie: `ka-admin-token=${token ?? ""}` } })); }
  catch { redirect("/admin/login"); }
  return <div className="min-h-dvh bg-pink-50/50 p-4 sm:p-8"><main className="mx-auto max-w-lg space-y-5 rounded-2xl bg-white p-5 shadow-sm sm:p-8">
    <h1 className="text-2xl font-bold">Minha conta</h1><p className="break-words text-sm text-gray-600">{admin.name} · {admin.email}</p>
    <h2 className="text-lg font-semibold">Alterar senha</h2><AdminPasswordForm required={admin.mustChangePassword} />
    {!admin.mustChangePassword && <AdminAccountSecurity />}
    {!admin.mustChangePassword && <Link href="/admin/dashboard" className="inline-flex min-h-11 items-center text-sm text-pink-600">Voltar ao painel</Link>}
    <form action="/api/auth/admin/logout" method="POST"><button className="min-h-11 text-sm text-gray-600">Sair</button></form>
  </main></div>;
}
