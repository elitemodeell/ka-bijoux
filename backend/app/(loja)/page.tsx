import type { Metadata } from "next";
import { orderedHomeProductSections } from '@shared/home-section-order';
import { Fragment } from "react";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import AnnouncementBar from "@/components/loja/AnnouncementBar";
import ProductCard from "@/components/loja/ProductCard";
import MasonryProductGrid, { masonryImageAspectRatio } from "@/components/loja/MasonryProductGrid";
import MarketplaceCampaignCard from "@/components/loja/MarketplaceCampaignCard";
import AnimatedSection from "@/components/loja/AnimatedSection";
import KABijouxStories from "@/components/loja/KABijouxStories";
import QuickCategoryBar from "@/components/loja/QuickCategoryBar";
import type { ProductCardProduct } from "@/lib/bling-catalog";
import { HOME_SECTION_DEFINITIONS, getHomePresentation } from "@/lib/home-content";
import { getHomeSections } from "@/lib/home-sections";
import { prisma } from "@/lib/prisma";
import { parseHomePresentationSettings } from "@/lib/home-presentation-settings";

const getCachedHomeSections = unstable_cache(() => getHomeSections(), ["ka-home-sections"], {
  revalidate: 60,
  tags: ["ka-home-sections"],
});

export const metadata: Metadata = {
  title: "KA Bijoux — Bijuterias, Óculos e Acessórios Femininos",
  description:
    "Descubra bijuterias, óculos de sol, capinhas e acessórios com estilo. Retirada e opções de entrega disponíveis no checkout. KA Bijoux — elegância que combina com você.",
};

const [christmasConfig, offersConfig, findsConfig, newConfig, bestConfig, giftsConfig, beautyConfig] =
  HOME_SECTION_DEFINITIONS;

export default async function HomePage() {
  await connection();
  const {
    especialNatal,
    ofertasRelampago,
    achadinhos,
    novidades,
    maisVendidos,
    paraPresentes,
    belezaAutocuidado,
  } = await getCachedHomeSections();
  const storeSettings = await prisma.storeSettings.findFirst({ select: { homePresentation: true } });
  const presentation = getHomePresentation(new Date(), parseHomePresentationSettings(storeSettings?.homePresentation));

  return (
    <main className="overflow-x-hidden">

      <div className="hidden md:block"><AnnouncementBar messages={presentation.announcements} theme={presentation.theme} /></div>

      <section className="bg-gradient-to-b from-[#fff1f5] via-[#fff9fb] to-white pt-[148px] md:bg-white md:pt-[26px]">
        <KABijouxStories presentation={presentation} />
      </section>

      <QuickCategoryBar />

      {orderedHomeProductSections(HOME_SECTION_DEFINITIONS).map((config) => {
        const products = ({ especialNatal, novidades, maisVendidos, achadinhos } as Partial<Record<string, ProductCardProduct[]>>)[config.key] ?? [];
        if (!products.length) return null;
        return <section key={config.id} data-home-shelf={config.id} className="ka-deferred-section bg-white py-3 sm:py-10">
          <div className="mx-auto max-w-7xl px-2 sm:px-6">
            <AnimatedSection className="mb-3 flex items-end justify-between sm:mb-8">
              <div>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-[#8b1538] sm:text-sm">{config.label}</span>
                <h2 className="font-playfair text-[25px] font-bold text-gray-900 sm:text-4xl">{config.title}</h2>
                {config.subtitle ? <p className="mt-0.5 text-[12px] text-gray-500 sm:text-base">{config.subtitle}</p> : null}
              </div>
              <Link href={config.route} className="inline-flex shrink-0 items-center gap-1 pb-1 text-[13px] font-semibold text-[#8b1538] sm:text-sm">Ver mais →</Link>
            </AnimatedSection>
            <SectionGrid products={products} keyPrefix={config.id} revealStep={35} moreHref={config.route} moreLabel={config.moreLabel} compact showProductBadge={config.key === "novidades"} />
          </div>
        </section>;
      })}

      {/* ── CTA Final ─────────────────────────────────────── */}
      <section className="ka-deferred-section py-24 bg-gradient-to-br from-[#1A0A0F] via-[#2D0A18] to-[#1A0A0F] relative overflow-hidden">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #FF4D6D 0%, transparent 70%)" }}
        />
        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center">
          <AnimatedSection>
            <span className="text-pink-400 text-sm font-semibold tracking-widest uppercase mb-4 block">
              Sua loja favorita
            </span>
            <h2 className="font-playfair text-4xl sm:text-5xl font-bold text-white mb-6">
              Pronta para se sentir{" "}
              <span className="ka-gradient-text">ainda mais linda?</span>
            </h2>
            <p className="text-gray-400 text-lg mb-10">
              Veja nossa coleção completa e encontre o acessório perfeito para cada momento.
            </p>
            <div className="flex items-center justify-center">
              <Link
                href="/produtos"
                className="ka-btn ka-pulse-glow bg-gradient-to-r from-pink-500 to-pink-400 text-white font-bold px-10 py-4 rounded-2xl text-base"
              >
                Ver coleção ✨
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>

    </main>
  );
}
type SectionGridProps = {
  products: ProductCardProduct[];
  moreHref: string;
  moreLabel: string;
  keyPrefix?: string;
  revealStep?: number;
  badgeSeal?: boolean;
  compact?: boolean;
  showProductBadge?: boolean;
  campaign?: { title: string; subtitle: string; href: string; image?: string; cta?: string; tone?: "rose" | "wine" };
};

function SectionGrid({
  products,
  moreHref,
  moreLabel,
  keyPrefix = "product",
  revealStep = 50,
  badgeSeal = false,
  compact = false,
  showProductBadge = false,
  campaign,
}: SectionGridProps) {
  return (
    <>
      <MasonryProductGrid desktopColumns={5}>
        {products.map((product, i) => (
          <Fragment key={`${keyPrefix}-${product.id}`}>
            <ProductCard product={{ ...product, badge: showProductBadge ? product.badge : null }} imageAspectRatio={masonryImageAspectRatio(i)} revealDelay={i * revealStep} badgeSeal={badgeSeal} compact={compact} />
            {campaign && i === 3 ? <MarketplaceCampaignCard {...campaign} /> : null}
          </Fragment>
        ))}
      </MasonryProductGrid>

      <div className="mt-5 flex justify-center sm:mt-8">
        <Link
          href={moreHref}
          className="ka-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-pink-400 px-6 py-3 text-sm font-black text-white shadow-[0_14px_30px_rgba(236,72,153,0.24)]"
        >
          {moreLabel}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </>
  );
}
