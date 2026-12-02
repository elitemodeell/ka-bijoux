export default function AdminLoading() {
  return <div role="status" aria-label="Carregando painel" className="space-y-4"><div className="h-8 w-48 animate-pulse rounded-xl bg-pink-100" /><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0,1,2,3].map(key => <div key={key} className="h-24 animate-pulse rounded-xl bg-gray-100" />)}</div><div className="h-64 animate-pulse rounded-2xl bg-gray-100" /><span className="sr-only">Carregando…</span></div>;
}
