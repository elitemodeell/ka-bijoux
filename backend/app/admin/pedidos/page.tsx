export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/prisma";
import Link from "@/components/admin/AdminLink";
import AdminIcon from "@/components/admin/AdminIcon";
import { OrderCount } from "@/components/admin/OperationalCounters";
import Header from "@/components/admin/Header";
import OrderStatusBadge from "@/components/admin/OrderStatusBadge";
import { OrderStatus, ShippingType } from "@prisma/client";
import { adminPageSession } from "@/lib/admin-page-session";
import { hasPermission } from "@/lib/admin-permissions";

const shippingLabel: Record<ShippingType, string> = {
  CORREIOS: "Correios",
  MOTOTAXI: "Mototáxi",
  RETIRADA: "Retirada",
};

async function getOrders(page: number, values: boolean, contact: boolean, status?: OrderStatus, customerId?: string) {
  return prisma.order.findMany({
    where: { ...(customerId ? { customerId } : {}), ...(status ? { status } : {}) },
    select: {
      id: true, orderNumber: true, total: values, shippingType: true, status: true, createdAt: true,
      customer: { select: { id: true, name: true, email: contact } },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 25, skip: (page - 1) * 25,
  });
}

const formatCurrency = (v: unknown) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v));

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string; page?: string; status?: string }>;
}) {
  const params = await searchParams;
  const admin = await adminPageSession("orders.view");
  const page = Math.min(100000, Math.max(1, Math.floor(Number(params.page) || 1)));
  const customer = params.customer?.trim() || undefined;
  const status = Object.values(OrderStatus).includes(params.status as OrderStatus) ? params.status as OrderStatus : undefined;
  const values = hasPermission(admin.role, admin.permissions, "financial.view");
  const contact = hasPermission(admin.role, admin.permissions, "customers.view");
  const [orders, total, groups] = await Promise.all([
    getOrders(page, values, contact, status, customer),
    prisma.order.count({ where: { ...(customer ? { customerId: customer } : {}), ...(status ? { status } : {}) } }),
    prisma.order.groupBy({ by: ["status"], where: customer ? { customerId: customer } : undefined, _count: { _all: true } }),
  ]);
  const statusCounts = Object.fromEntries(groups.map(row => [row.status, row._count._all]));
  const pageUrl = (next: number) => `/admin/pedidos?${new URLSearchParams({ page: String(next), ...(customer ? { customer } : {}), ...(status ? { status } : {}) })}`;

  return (
    <div>
      <Header
        title="Pedidos"
        subtitle={`${total} pedidos encontrados · página ${page}`}
      />

      {/* Status summary pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { status: OrderStatus.AGUARDANDO_PAGAMENTO, label: "Aguard. Pix",   color: "bg-yellow-50 text-yellow-700 border border-yellow-200" },
          { status: OrderStatus.PAGAMENTO_PENDENTE,   label: "Em análise",    color: "bg-amber-50 text-amber-700 border border-amber-200" },
          { status: OrderStatus.PAGAMENTO_APROVADO,   label: "Pago",          color: "bg-green-50 text-green-700 border border-green-200" },
          { status: OrderStatus.PAGAMENTO_EXPIRADO,   label: "Expirado",      color: "bg-orange-50 text-orange-700 border border-orange-200" },
          { status: OrderStatus.REEMBOLSO_PENDENTE,   label: "Reembolso",     color: "bg-violet-50 text-violet-700 border border-violet-200" },
          { status: OrderStatus.EM_SEPARACAO,         label: "Em Separação",  color: "bg-blue-50 text-blue-700 border border-blue-200" },
          { status: OrderStatus.EMBALADO,             label: "Embalado",       color: "bg-pink-50 text-pink-700 border border-pink-200" },
          { status: OrderStatus.DESPACHADO,           label: "Despachado",     color: "bg-cyan-50 text-cyan-700 border border-cyan-200" },
          { status: OrderStatus.ENVIADO_CORREIOS,     label: "Correios",       color: "bg-cyan-50 text-cyan-700 border border-cyan-200" },
          { status: OrderStatus.SAIU_PARA_ENTREGA,    label: "Saiu Entrega",  color: "bg-purple-50 text-purple-700 border border-purple-200" },
          { status: OrderStatus.ENTREGUE,             label: "Entregue",      color: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
        ].map(({ status, label, color }) => (
          <Link prefetch={false} href={`/admin/pedidos?${new URLSearchParams({ status, ...(customer ? { customer } : {}) })}`} key={status} className={`inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium ${color}`}>
            {label}: <strong>{customer ? statusCounts[status] ?? 0 : <OrderCount status={status} initial={statusCounts[status] ?? 0} />}</strong>
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden p-0">
        <form className="flex flex-wrap gap-2 p-4" action="/admin/pedidos"><select className="input-field w-auto" name="status" aria-label="Filtrar pedidos" defaultValue={status ?? ""}><option value="">Todos os status</option>{Object.values(OrderStatus).map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select>{customer && <input type="hidden" name="customer" value={customer} />}<button className="btn-secondary">Filtrar</button></form>
        <div className="overflow-x-auto">
          <table className="admin-table w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-3 px-4 text-gray-500 font-medium">Pedido</th>
                <th className="text-left py-3 px-4 text-gray-500 font-medium">Cliente</th>
                {values && <th className="text-left py-3 px-4 text-gray-500 font-medium">Total</th>}
                <th className="text-left py-3 px-4 text-gray-500 font-medium">Entrega</th>
                <th className="text-left py-3 px-4 text-gray-500 font-medium">Status</th>
                <th className="text-left py-3 px-4 text-gray-500 font-medium">Data</th>
                <th className="py-3 px-4"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td data-label="Pedido" className="py-3 px-4">
                    <p className="font-mono text-xs text-pink-600 font-bold">{order.orderNumber}</p>
                    <p className="text-xs text-gray-400">{order._count.items} itens</p>
                  </td>
                  <td data-label="Cliente" className="py-3 px-4">
                    <p className="font-medium text-gray-800">{order.customer.name}</p>
                    {contact && <p className="text-xs text-gray-400">{order.customer.email}</p>}
                  </td>
                  {values && <td data-label="Total" className="py-3 px-4 font-semibold">{formatCurrency(order.total)}</td>}
                  <td data-label="Entrega" className="py-3 px-4 text-xs text-gray-600">{shippingLabel[order.shippingType]}</td>
                  <td data-label="Status" className="py-3 px-4"><OrderStatusBadge status={order.status} /></td>
                  <td data-label="Data" className="py-3 px-4 text-gray-400 text-xs">
                    {new Date(order.createdAt).toLocaleDateString("pt-BR")}
                  </td>
                  <td data-label="Ações" className="py-3 px-4">
                    <Link href={`/admin/pedidos/${order.id}`} className="inline-flex min-h-11 items-center text-xs font-medium text-pink-500 hover:text-pink-600">
                      Abrir pedido →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {orders.length === 0 && (
            <div className="py-16 text-center text-gray-400">
              <AdminIcon name="orders" className="mx-auto mb-3 h-8 w-8" />
              <p className="font-medium">Nenhum pedido ainda.</p>
            </div>
          )}
          <nav aria-label="Paginação de pedidos" className="flex justify-between p-4">{page > 1 ? <Link className="btn-secondary" href={pageUrl(page - 1)}>Anterior</Link> : <span />}{page * 25 < total && <Link className="btn-secondary" href={pageUrl(page + 1)}>Próxima</Link>}</nav>
        </div>
      </div>
    </div>
  );
}
