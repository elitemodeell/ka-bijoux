export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/prisma";
import Header from "@/components/admin/Header";
import Link from "@/components/admin/AdminLink";
import AdminIcon from "@/components/admin/AdminIcon";
import type { Prisma } from "@prisma/client";
import { adminPageSession } from "@/lib/admin-page-session";
import { hasPermission } from "@/lib/admin-permissions";

async function getProducts(page: number, where: Prisma.ProductWhereInput) {
  return prisma.product.findMany({
    where,
    select: { id: true, name: true, stock: true, minStock: true, category: { select: { name: true } } },
    take: 50, skip: (page - 1) * 50,
    orderBy: [{ stock: "asc" }, { name: "asc" }],
  });
}

export default async function EstoquePage({ searchParams }: { searchParams: Promise<{ page?: string; stock?: string }> }) {
  const admin = await adminPageSession("inventory.view");
  const canManage = hasPermission(admin.role, admin.permissions, "products.manage");
  const params = await searchParams;
  const page = Math.min(100000, Math.max(1, Math.floor(Number(params.page) || 1)));
  const where: Prisma.ProductWhereInput = { active: true, ...(params.stock === "low" ? { stock: { lte: prisma.product.fields.minStock } } : params.stock === "out" ? { stock: { lte: 0 } } : {}) };
  const [products, total] = await Promise.all([getProducts(page, where), prisma.product.count({ where })]);
  const lowStock = products.filter((p) => p.stock <= p.minStock);
  const outOfStock = products.filter((p) => p.stock === 0);

  return (
    <div>
      <Header
        title="Controle de Estoque"
        subtitle={`${total} produtos ativos · página ${page} · ${lowStock.length} com estoque baixo nesta página`}
      />

      <div className="mb-4 flex flex-wrap gap-2"><Link className="btn-secondary" href="/admin/estoque">Todos</Link><Link className="btn-secondary" href="/admin/estoque?stock=low">Estoque baixo</Link><Link className="btn-secondary" href="/admin/estoque?stock=out">Sem estoque</Link></div>
      {/* Compact, page-scoped summaries; product edits remain permission-gated. */}
      {outOfStock.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-red-700"><AdminIcon name="alert" />{outOfStock.length} produtos sem estoque nesta página</p>
        </div>
      )}

      {lowStock.length > 0 && outOfStock.length !== lowStock.length && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 mb-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-yellow-800"><AdminIcon name="inventory" />{lowStock.filter(p => p.stock > 0).length} produtos com estoque baixo nesta página</p>
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <table className="admin-table w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left py-3 px-4 text-gray-500 font-medium">Produto</th>
              <th className="text-left py-3 px-4 text-gray-500 font-medium">Categoria</th>
              <th className="text-center py-3 px-4 text-gray-500 font-medium">Estoque Atual</th>
              <th className="text-center py-3 px-4 text-gray-500 font-medium">Mínimo</th>
              <th className="text-center py-3 px-4 text-gray-500 font-medium">Situação</th>
              {canManage && <th className="py-3 px-4"><span className="sr-only">Ações</span></th>}
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const isOut = product.stock === 0;
              const isLow = product.stock <= product.minStock && !isOut;
              return (
                <tr key={product.id} className={`border-b border-gray-50 transition-colors ${isOut ? "bg-red-50/50" : isLow ? "bg-yellow-50/50" : "hover:bg-gray-50"}`}>
                  <td data-label="Produto" className="py-3 px-4 font-medium text-gray-900">{product.name}</td>
                  <td data-label="Categoria" className="py-3 px-4 text-gray-500 text-xs">{product.category.name}</td>
                  <td data-label="Estoque atual" className="py-3 px-4 text-center">
                    <span className={`font-bold text-base ${isOut ? "text-red-500" : isLow ? "text-yellow-600" : "text-gray-900"}`}>
                      {product.stock}
                    </span>
                  </td>
                  <td data-label="Mínimo" className="py-3 px-4 text-center text-gray-500">{product.minStock}</td>
                  <td data-label="Situação" className="py-3 px-4 text-center">
                    {isOut ? (
                      <span className="badge-status bg-red-100 text-red-700">Sem estoque</span>
                    ) : isLow ? (
                      <span className="badge-status bg-yellow-100 text-yellow-700">Baixo</span>
                    ) : (
                      <span className="badge-status bg-green-100 text-green-700">Normal</span>
                    )}
                  </td>
                  {canManage && <td data-label="Ações" className="py-3 px-4">
                    <Link href={`/admin/produtos/${product.id}`} className="inline-flex min-h-11 items-center text-xs font-medium text-pink-500 hover:text-pink-600">
                      Editar →
                    </Link>
                  </td>}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!products.length && <div className="admin-empty"><AdminIcon name="inventory" /><h3>Nenhum produto neste filtro</h3><p>Selecione outra situação de estoque.</p></div>}
        <nav aria-label="Paginação de estoque" className="flex justify-between p-4">{page > 1 ? <Link className="btn-secondary" href={`/admin/estoque?page=${page - 1}&stock=${params.stock === "low" || params.stock === "out" ? params.stock : ""}`}>Anterior</Link> : <span />}{page * 50 < total && <Link className="btn-secondary" href={`/admin/estoque?page=${page + 1}&stock=${params.stock === "low" || params.stock === "out" ? params.stock : ""}`}>Próxima</Link>}</nav>
      </div>
    </div>
  );
}
