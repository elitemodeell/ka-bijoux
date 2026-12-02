export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import Header from "@/components/admin/Header";
import Link from "@/components/admin/AdminLink";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminPageSession } from "@/lib/admin-page-session";
import { hasPermission } from "@/lib/admin-permissions";

async function getCustomers(page: number, values: boolean, q?: string) {
  return prisma.customer.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : undefined,
    take: 50, skip: (page - 1) * 50,
    select: {
      id: true, name: true, email: true, phone: true, active: true, createdAt: true,
      _count: { select: { orders: true } },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { createdAt: true, total: values, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

const fmt = (v: unknown) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v));

const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(d);

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const admin = await adminPageSession("customers.view");
  const values = hasPermission(admin.role, admin.permissions, "financial.view");
  const params = await searchParams;
  const page = Math.min(100000, Math.max(1, Math.floor(Number(params.page) || 1)));
  const q = params.q?.trim().slice(0, 100);
  const [customers, total, withOrders] = await Promise.all([getCustomers(page, values, q), prisma.customer.count({ where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : undefined }), prisma.customer.count({ where: { orders: { some: {} } } })]);
  const pageUrl = (next: number) => `/admin/clientes?${new URLSearchParams({ page: String(next), ...(q ? { q } : {}) })}`;

  const totalRevenue = values ? await prisma.payment.aggregate({
    _sum: { amount: true },
    where: { status: "PAGO" },
  }) : null;

  return (
    <div>
      <Header
        title="Clientes"
        subtitle={`${total} clientes encontrados · página ${page}`}
      />

      {/* Resumo */}
      <div className={`mb-6 grid grid-cols-1 gap-4 ${values ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        <div className="card">
          <p className="text-sm text-gray-500">Total de clientes</p>
          <p className="mt-1 text-2xl font-black text-gray-900">{total}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Clientes com pedido</p>
          <p className="mt-1 text-2xl font-black text-pink-500">
            {withOrders}
          </p>
        </div>
        {values && <div className="card">
          <p className="text-sm text-gray-500">Receita total (pagos)</p>
          <p className="mt-1 text-2xl font-black text-green-600">
            {values ? fmt(totalRevenue?._sum.amount ?? 0) : "Restrito"}
          </p>
        </div>}
      </div>

      <form action="/admin/clientes" className="mb-4 flex gap-2"><input className="input-field" name="q" aria-label="Pesquisar clientes" defaultValue={q} placeholder="Nome ou e-mail" /><button className="btn-secondary">Pesquisar</button></form>
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="admin-table w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Cliente</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Contato</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Pedidos</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Último pedido</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Cadastro</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => {
                const last = c.orders[0];
                return (
                  <tr key={c.id} className="border-b border-gray-50 transition-colors hover:bg-gray-50">
                    <td data-label="Cliente" className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-pink-100 text-sm font-bold text-pink-600">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{c.name}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Contato" className="px-4 py-3">
                      <p className="text-gray-700">{c.email}</p>
                      {c.phone && <p className="text-xs text-gray-400">{c.phone}</p>}
                    </td>
                    <td data-label="Pedidos" className="px-4 py-3">
                      {c._count.orders > 0 && hasPermission(admin.role, admin.permissions, "orders.view") ? (
                        <Link
                          href={`/admin/pedidos?customer=${c.id}`}
                          className="inline-flex min-h-11 items-center rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-pink-600 hover:bg-pink-100"
                        >
                          {c._count.orders} pedido{c._count.orders !== 1 ? "s" : ""}
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-500">{c._count.orders || "Nenhum"}</span>
                      )}
                    </td>
                    <td data-label="Último pedido" className="px-4 py-3">
                      {last ? (
                        <div>
                          {values && <p className="font-medium text-gray-700">{fmt(last.total)}</p>}
                          <p className="text-xs text-gray-400">{fmtDate(last.createdAt)}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td data-label="Cadastro" className="px-4 py-3 text-xs text-gray-500">{fmtDate(c.createdAt)}</td>
                    <td data-label="Status" className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                        c.active
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-600"
                      }`}>
                        {c.active ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {customers.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-gray-400">
              <AdminIcon name="customers" className="h-8 w-8" />
              <p className="text-sm">Nenhum cliente cadastrado ainda.</p>
            </div>
          )}
          <nav aria-label="Paginação de clientes" className="flex justify-between p-4">{page > 1 ? <Link className="btn-secondary" href={pageUrl(page - 1)}>Anterior</Link> : <span />}{page * 50 < total && <Link className="btn-secondary" href={pageUrl(page + 1)}>Próxima</Link>}</nav>
        </div>
      </div>
    </div>
  );
}
