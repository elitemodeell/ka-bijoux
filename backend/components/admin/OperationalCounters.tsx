"use client";
import { useAdminNotifications } from "./AdminNotifications";
import AdminIcon, { type AdminIconName } from "./AdminIcon";
import Link from "./AdminLink";

const indicators: { status: string; title: string; detail: string; icon: AdminIconName; tone: string }[] = [
  { status: "PAGAMENTO_APROVADO", title: "A separar", detail: "Pagamento aprovado", icon: "orders", tone: "amber" },
  { status: "EM_SEPARACAO", title: "Em preparação", detail: "Separação em andamento", icon: "inventory", tone: "blue" },
  { status: "SAIU_PARA_ENTREGA", title: "Em entrega", detail: "Saíram para entrega", icon: "truck", tone: "purple" },
  { status: "PRONTO_PARA_RETIRADA", title: "Para retirada", detail: "Aguardando o cliente", icon: "check", tone: "green" },
];
export function OrderCount({ status, initial }: { status: string; initial: number }) {
  const state = useAdminNotifications();
  return <>{state && Object.keys(state.counters).length ? state.counters[status] ?? 0 : initial}</>;
}
export function OperationalCounters({ initial }: { initial: Record<string, number> }) {
  const state = useAdminNotifications();
  const counters = state?.counters && Object.keys(state.counters).length ? state.counters : initial;
  return <section aria-label="Indicadores de pedidos" className="admin-operational-stats">{indicators.map(item => <Link key={item.status} href={`/admin/pedidos?status=${item.status}`} className="admin-metric"><div className="flex items-center justify-between"><span className="admin-icon-tile" data-tone={item.tone}><AdminIcon name={item.icon} /></span><AdminIcon name="arrow" className="text-gray-400" /></div><strong>{counters[item.status] ?? 0}</strong><h3>{item.title}</h3><p>{item.detail}</p></Link>)}</section>;
}
