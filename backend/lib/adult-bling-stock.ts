import { CommercialReviewError, type StockProof } from "./adult-commercial";
import { z } from "zod";
import { blingOAuthConfigured, currentBlingEnvironment, getBlingAccessToken, type BlingOAuthEnvironment } from "./bling-oauth";
const productSchema = z.array(z.object({ id: z.number().int().positive(), codigo: z.string(), preco: z.number().finite().positive(), formato: z.string(), situacao: z.string(), estoque: z.object({ saldoVirtualTotal: z.number().int().nonnegative().optional() }).optional() }));
const balanceSchema = z.array(z.object({ produto: z.object({ id: z.number().int().positive(), codigo: z.string() }), saldoVirtualTotal: z.number().int().nonnegative() }));
export async function readAdultBlingStock(products: { sku: string | null; blingId: string | null }[], request = fetch, env: BlingOAuthEnvironment & { BLING_ACCESS_TOKEN?: string } = { ...currentBlingEnvironment(), BLING_ACCESS_TOKEN: process.env.BLING_ACCESS_TOKEN }): Promise<StockProof[]> {
  if (!products.length || products.length > 22 || products.some(p => !p.sku || !/^310400\d{7}$/.test(p.sku))) throw new CommercialReviewError("Seleção de estoque inválida.", 422);
  const token = env.BLING_ACCESS_TOKEN || (blingOAuthConfigured(env) ? await getBlingAccessToken(env, request) : undefined);
  if (!token) throw new CommercialReviewError("A conexão Bling do backend precisa ser autorizada para atualizar o estoque automaticamente.", 503);
  const get = async (path: string, params: URLSearchParams) => {
    const url = new URL(`https://api.bling.com.br/Api/v3${path}`); url.search = params.toString();
    const result = await request(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!result.ok) throw new CommercialReviewError("Não foi possível confirmar o estoque no Bling. A venda permanece protegida.", 503);
    const payload = await result.json(); if (!Array.isArray(payload.data)) throw new CommercialReviewError("Resposta de estoque inválida.", 503); return payload.data;
  };
  const list = productSchema.parse(await get("/produtos", new URLSearchParams([["limite", "100"], ["criterio", "5"], ...products.map(p => ["codigos[]", p.sku!] as [string, string])])));
  if (list.length !== products.length || new Set(list.map(p => p.codigo)).size !== products.length || list.some(p => !products.some(expected => expected.sku === p.codigo && (!expected.blingId || expected.blingId === String(p.id))))) throw new CommercialReviewError("A identidade dos produtos do Bling precisa de conferência.");
  // The existing authorized product API supplies aggregate virtual stock. Use
  // this real field when complete, without adding inventory scopes to the app.
  // Never infer a missing balance, use stale snapshots or hide an API error.
  const balances = list.every(p => p.estoque?.saldoVirtualTotal !== undefined)
    ? list.map(p => ({ produto: { id: p.id, codigo: p.codigo }, saldoVirtualTotal: p.estoque!.saldoVirtualTotal! }))
    : balanceSchema.parse(await get("/estoques/saldos", new URLSearchParams(list.map(p => ["idsProdutos[]", String(p.id)]))));
  if (balances.length !== list.length || new Set(balances.map(b => b.produto.id)).size !== list.length || balances.some(b => !list.some(p => p.id === b.produto.id && p.codigo === b.produto.codigo))) throw new CommercialReviewError("O lote de saldos do Bling não corresponde à seleção.");
  const now = new Date().toISOString();
  return list.map(p => {
    const matches = balances.filter(b => String(b.produto?.id) === String(p.id) && b.produto?.codigo === p.codigo);
    if (matches.length !== 1 || !Number.isSafeInteger(matches[0].saldoVirtualTotal) || matches[0].saldoVirtualTotal < 0 || !Number.isFinite(Number(p.preco)) || Number(p.preco) <= 0 || p.formato !== "S") throw new CommercialReviewError("O saldo ou formato do produto exige conferência.");
    return { sku: p.codigo, blingId: String(p.id), price: Number(p.preco), stock: matches[0].saldoVirtualTotal, active: p.situacao === "A", format: p.formato, observedAt: now, source: "official-backend-Bling" };
  });
}
