import type { Metadata } from "next";
import Link from "next/link";
import { requireVerifiedAdultPage } from "@/lib/adult-page-access";
import { adultReleaseEnabled } from "@/lib/adult-policy";
import AdultStorefrontUnavailable from "@/components/loja/AdultStorefrontUnavailable";
import ProductListingPage from "@/components/loja/ProductListingPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sex Shop +18 — KA Bijoux",
  robots: { index: false, follow: false },
};
type SearchParams = Record<string, string | string[] | undefined>;

export default async function SexShopPage({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  await requireVerifiedAdultPage();
  if (!adultReleaseEnabled()) return <AdultStorefrontUnavailable />;
  return <>
    <nav className="mx-auto flex max-w-7xl flex-wrap gap-4 px-4 pt-28 text-sm font-semibold text-[#900b42]" aria-label="Navegação Sex Shop">
      <Link href="/">← Voltar para a loja</Link>
      <Link href="/carrinho">Meu carrinho</Link>
    </nav>
    <ProductListingPage title="Sex Shop +18" description="Um espaço exclusivo para maiores de 18 anos."
      basePath="/categoria/sex-shop" categorySlug="sex-shop" adultNotice searchParams={await searchParams} />
  </>;
}
