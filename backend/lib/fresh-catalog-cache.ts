import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { appStoreHandler, hasReviewedAppStoreAccess } from "./distribution-context";
import { CURRENT_SECURITY_REVISION } from "../../shared/current-release-contract.cjs";

// Every request checks a current database snapshot. This is NOT a TTL policy
// cache: revocation, photo replacement, prices and stock invalidate immediately.
// Fingerprints are computed inside PostgreSQL; private rows/SQL parameters are
// never transferred or logged. Only public review/customer display fields enter.
const sources = [
  ["products", "to_jsonb(t)"], ["categories", "to_jsonb(t)"],
  ["product_images", "to_jsonb(t)"], ["product_variations", "to_jsonb(t)"],
  ["adult_media", "to_jsonb(t)"], ["story_groups", "to_jsonb(t)"],
  ["story_items", "to_jsonb(t)"], ["reviews", "to_jsonb(t)"],
  ["store_settings", "jsonb_build_array(t.id, t.\"homePresentation\")"],
  ["customers", "jsonb_build_array(t.id, t.name)"],
  ["addresses", "jsonb_build_array(t.id,t.\"customerId\",t.city,t.state,t.\"isDefault\")"],
  ["orders", "jsonb_build_array(t.id,t.status)"],
  ["payments", "jsonb_build_array(t.id,t.\"orderId\",t.status)"],
  ["order_items", "jsonb_build_array(t.id,t.\"orderId\",t.\"productId\",t.quantity)"],
] as const;
const revisionQuery = Prisma.sql`SELECT encode(sha256(convert_to(${Prisma.join(sources.map(([table, row]) =>
  Prisma.raw(`(SELECT encode(sha256(convert_to(COALESCE(string_agg(encode(sha256(convert_to((${row})::text, 'UTF8')), 'hex'), '' ORDER BY t.id), ''), 'UTF8')), 'hex') FROM public."${table}" t)`)), " || ':' || ")}, 'UTF8')), 'hex') AS revision`;

type Entry = { body: ArrayBuffer; headers: [string, string][]; bytes: number; status: number };
const entries = new Map<string, Entry>();
const pending = new Map<string, Promise<Entry>>();
let cachedBytes = 0;
const MAX_BYTES = 4 * 1024 * 1024;

let revisionPending: Promise<string> | null = null;
export async function readCatalogRevision() {
  // Coalesce overlapping snapshot reads only; there is deliberately no TTL.
  if (!revisionPending) revisionPending = (async () => {
    const rows = await prisma.$queryRaw<{ revision: string }[]>(revisionQuery);
    if (!/^[a-f0-9]{64}$/.test(rows[0]?.revision ?? "")) throw new Error("Catalogue revision unavailable");
    return rows[0].revision;
  })().finally(() => { revisionPending = null; });
  return revisionPending;
}

export async function freshCatalogResponse(request: Request, load: () => Promise<Response>, checkRevision:()=>Promise<string> = readCatalogRevision) {
  const started = performance.now();
  let revision: string;
  try { revision = await checkRevision(); if(!/^[a-f0-9]{64}$/.test(revision))throw Error('Invalid current revision'); }
  catch { return Response.json({ error: "Catálogo temporariamente indisponível." }, { status: 503, headers: { "Cache-Control": "private, no-store" } }); }
  const checkedAt = performance.now();
  const variant = [request.url, request.headers.get("x-ka-platform"), request.headers.get("x-ka-app-version"), request.headers.get("x-ka-home-editorial-order")];
  const key = createHash("sha256").update(JSON.stringify(["APP_STORE", "fresh-catalog-v1", CURRENT_SECURITY_REVISION, process.env.VERCEL_URL ?? "local", new Date().toISOString().slice(0,10), revision, variant])).digest("hex");
  const tag = `"ka-catalog-v1-${key}"`;
  const headers = { "Cache-Control": "private, no-store", ETag: tag, "Server-Timing": `catalog_revision;dur=${(checkedAt-started).toFixed(1)}` };
  // A 304 is permitted only after the CURRENT policy/data fingerprint matched.
  // No offline or failed-database fallback can replay an earlier catalogue.
  if (request.headers.get("if-none-match") === tag) return new Response(null, { status: 304, headers });
  let entry = entries.get(key);
  const hit = Boolean(entry);
  if (!entry) {
    let task = pending.get(key);
    if (!task) {
      task = (async () => {
        const response = await load();
        const body = await response.arrayBuffer(), bytes = body.byteLength;
        const value: Entry = { body, bytes, status: response.status, headers: [...response.headers.entries()] };
        if (response.status === 200 && !response.headers.has("set-cookie") && bytes <= 512*1024) {
          while (entries.size >= 24 || cachedBytes+bytes > MAX_BYTES) {
            const oldest = entries.keys().next().value; if (!oldest) break;
            cachedBytes -= entries.get(oldest)!.bytes; entries.delete(oldest);
          }
          entries.set(key,value); cachedBytes += bytes;
        }
        return value;
      })();
      if (pending.size < 16) pending.set(key,task);
    }
    try { entry = await task ?? undefined; } finally { pending.delete(key); }
    // Failed loaders are never cached or substituted by an earlier revision.
    if (!entry) return Response.json({ error: "Catálogo temporariamente indisponível." }, { status: 503, headers });
  }
  const response = new Response(entry.body.slice(0), { status: entry.status, headers: entry.headers });
  for (const [name,value] of Object.entries(headers)) response.headers.set(name,value);
  if (entry.status !== 200) response.headers.delete("ETag");
  response.headers.set("Server-Timing", `${headers["Server-Timing"]}, catalog;dur=${(performance.now()-checkedAt).toFixed(1)};desc="${hit?'hit':'miss'}"`);
  return response;
}

export function appStoreCatalogHandler<T extends (...args: any[]) => Promise<Response>>(handler: T): T {
  // A shared public catalogue cache must never replay an age-authorized view.
  return appStoreHandler(((...args: Parameters<T>) => hasReviewedAppStoreAccess()
    ? handler(...args) : freshCatalogResponse(args[0], () => handler(...args))) as T);
}
