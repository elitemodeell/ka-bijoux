export const dynamic = "force-dynamic";

import Header from "@/components/admin/Header";
import AdminIcon from "@/components/admin/AdminIcon";
import Link from "@/components/admin/AdminLink";
import OrderStatusBadge from "@/components/admin/OrderStatusBadge";
import { OperationalCounters } from "@/components/admin/OperationalCounters";
import { adminNavigation } from "@/components/admin/admin-navigation";
import { adminPageSession } from "@/lib/admin-page-session";
import { hasPermission } from "@/lib/admin-permissions";
import { getOperationalDashboard } from "@/lib/admin-operational-dashboard";

const currency = (value: unknown) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value ?? 0));

export default async function DashboardPage() {
  const admin = await adminPageSession("dashboard.view");
  const can = (permission: Parameters<typeof hasPermission>[2]) => hasPermission(admin.role, admin.permissions, permission);
  const data = await getOperationalDashboard(admin);
  const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const actions = [
    { status: "PAGAMENTO_APROVADO", title: "Preparar pedidos pagos", description: "Pagamentos aprovados aguardando separação.", icon: "orders" as const },
    { status: "EM_SEPARACAO", title: "Acompanhar a separação", description: "Confira os pedidos em preparação.", icon: "inventory" as const },
    { status: "PRONTO_PARA_RETIRADA", title: "Organizar retiradas", description: "Pedidos prontos para receber o cliente.", icon: "check" as const },
    { status: "REEMBOLSO_PENDENTE", title: "Acompanhar reembolsos", description: "Solicitações pendentes de acompanhamento.", icon: "alert" as const },
  ].filter(action => (data.counters[action.status] ?? 0) > 0);
  return <div className="admin-dashboard">
    <Header title={`Olá, ${admin.name.split(" ")[0]}.`} subtitle={date} action={<span className="admin-workspace-badge"><AdminIcon name="shield" />Acesso individual e protegido</span>} />
    <div className="admin-section-heading"><div><span className="admin-eyebrow">VISÃO OPERACIONAL</span><h2>Seu dia na KA Bijoux</h2></div><span className="text-xs text-gray-500">Dados reais da loja</span></div>
    {can("orders.view") && <OperationalCounters initial={data.counters} />}
    <div className="admin-overview-grid">
      {data.products !== null && <Link href="/admin/produtos" className="admin-overview-item"><span className="admin-icon-tile" data-tone="pink"><AdminIcon name="product" /></span><div><strong>{data.products.toLocaleString("pt-BR")}</strong><span>Produtos ativos</span></div><AdminIcon name="arrow" /></Link>}
      {data.customers !== null && <Link href="/admin/clientes" className="admin-overview-item"><span className="admin-icon-tile" data-tone="blue"><AdminIcon name="customers" /></span><div><strong>{data.customers.toLocaleString("pt-BR")}</strong><span>Clientes ativos</span></div><AdminIcon name="arrow" /></Link>}
      {data.lowStock !== null && <Link href="/admin/estoque?stock=low" className="admin-overview-item"><span className="admin-icon-tile" data-tone="amber"><AdminIcon name="alert" /></span><div><strong>{data.lowStock.toLocaleString("pt-BR")}</strong><span>No mínimo de estoque ou abaixo</span></div><AdminIcon name="arrow" /></Link>}
      {data.values && <div className="admin-overview-item"><span className="admin-icon-tile" data-tone="green"><AdminIcon name="wallet" /></span><div><strong>{currency(data.todaySales?._sum.total)}</strong><span>Pagos hoje · {data.todaySales?._count ?? 0} pedidos</span></div></div>}
      {data.values && <div className="admin-overview-item"><span className="admin-icon-tile" data-tone="green"><AdminIcon name="chart" /></span><div><strong>{currency(data.monthSales?._sum.total)}</strong><span>Vendas pagas neste mês</span></div></div>}
    </div>
    <div className="admin-dashboard-columns">
      <div className="space-y-5">
        {can("orders.view") && <section className="card p-0 overflow-hidden"><div className="admin-card-heading"><div><h2>Pedidos recentes</h2><p>Últimos pedidos recebidos</p></div><Link href="/admin/pedidos" className="admin-text-link">Ver todos <AdminIcon name="arrow" /></Link></div>
          <table className="admin-table admin-recent-table w-full text-sm"><thead><tr><th>Pedido</th><th>Status</th>{data.values && <th>Total</th>}<th>Data</th><th><span className="sr-only">Detalhes</span></th></tr></thead><tbody>{data.recent.map(order => <tr key={order.id}><td data-label="Pedido"><Link href={`/admin/pedidos/${order.id}`} className="font-semibold text-gray-900">{order.orderNumber}</Link><span className="block text-xs text-gray-500">{order._count.items} itens</span></td><td data-label="Status"><OrderStatusBadge status={order.status} /></td>{data.values && <td data-label="Total">{currency(order.total)}</td>}<td data-label="Data" className="text-xs text-gray-500">{new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(order.createdAt)}</td><td data-label="Ações"><Link href={`/admin/pedidos/${order.id}`} className="admin-text-link" aria-label={`Abrir pedido ${order.orderNumber}`}><AdminIcon name="arrow" /></Link></td></tr>)}</tbody></table>
          {!data.recent.length && <div className="admin-empty"><AdminIcon name="orders" /><h3>Nenhum pedido por aqui</h3><p>Os novos pedidos aparecerão nesta lista.</p></div>}
        </section>}
        <section><div className="admin-section-heading"><h2>Acessos rápidos</h2></div><div className="admin-quick-grid">{adminNavigation.filter(item => !item.bottom && ["products.view", "notifications.view", "reports.view"].includes(item.permission) && can(item.permission)).map(item => <Link key={item.href} href={item.href} className="admin-quick-link"><span className="admin-icon-tile"><AdminIcon name={item.icon} /></span><div><h3>{item.label}</h3><p>{item.description}</p></div><AdminIcon name="arrow" /></Link>)}<Link href="/admin/minha-conta" className="admin-quick-link"><span className="admin-icon-tile"><AdminIcon name="shield" /></span><div><h3>Minha conta</h3><p>Senha e autenticação em duas etapas</p></div><AdminIcon name="arrow" /></Link></div></section>
      </div>
      <section className="card admin-priority"><div className="admin-card-heading"><div><span className="admin-eyebrow">PRÓXIMAS AÇÕES</span><h2>Precisa de atenção</h2></div><AdminIcon name="clock" /></div>
        {can("orders.view") && actions.map(action => <Link key={action.status} href={`/admin/pedidos?status=${action.status}`} className="admin-priority-action"><span className="admin-icon-tile" data-tone="amber"><AdminIcon name={action.icon} /></span><div><h3>{action.title}</h3><p>{action.description}</p></div><strong>{data.counters[action.status]}</strong></Link>)}
        {can("orders.view") && !actions.length && <div className="admin-empty"><AdminIcon name="check" /><h3>Tudo em dia</h3><p>Nenhum pedido nestas etapas de atenção.</p></div>}
        {data.lowStock !== null && data.lowStock > 0 && <Link href="/admin/estoque?stock=low" className="admin-priority-action"><span className="admin-icon-tile" data-tone="amber"><AdminIcon name="inventory" /></span><div><h3>Conferir estoque baixo</h3><p>Produtos no mínimo cadastrado ou abaixo dele.</p></div><strong>{data.lowStock}</strong></Link>}
        <p className="admin-permission-note"><AdminIcon name="shield" />Você vê apenas as informações autorizadas para sua conta.</p>
      </section>
    </div>
  </div>;
}
