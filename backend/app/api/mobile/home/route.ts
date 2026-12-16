import { prisma } from "@/lib/prisma";
import { mobileDistribution } from "@/lib/distribution-context";
import { orderedHomeProductSections } from '@shared/home-section-order';
import {
  googlePlayCategoryWhere,
  googlePlayProductWhere,
  googlePlayReviewWhere,
  googlePlayStoryGroupWhere,
  googlePlayStoryItemWhere,
  toGooglePlayPublicData,
} from "@/lib/google-play-distribution";
import {
  HOME_BENEFITS,
  HOME_FINAL_CTA,
  HOME_QUICK_CATEGORIES,
  HOME_SECTION_DEFINITIONS,
  getHomePresentation,
} from "@/lib/home-content";
import { getHomeSections, getInitialHomeSections, getLegacyIosChristmasFinds } from "@/lib/home-sections";
import { needsLegacyIosChristmasShelf } from '@/lib/home-legacy-ios';
import { parseHomePresentationSettings } from "@/lib/home-presentation-settings";
import { HIDDEN_HOME_SHORTCUT_STORY_IDS, publicStoryGroupWhere, serializeStoryGroup } from "@/lib/stories";
import { apiError, apiSuccess } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const apple = mobileDistribution() === "APP_STORE";
    const phase = apple ? new URL(request.url).searchParams.get("phase") : null;
    const socialOnly = phase === "social", initial = phase === 'initial', catalogueOnly = phase === "catalogue" || initial;
    const itemPolicy = googlePlayStoryItemWhere();
    const [sections, categories, categoryCounts, stories, reviews, storeSettings] = await Promise.all([
      socialOnly ? Promise.resolve({ especialNatal:[], ofertasRelampago:[], achadinhos:[], novidades:[], maisVendidos:[], paraPresentes:[], belezaAutocuidado:[] }) : initial ? getInitialHomeSections() : getHomeSections({ googlePlay: true }),
      socialOnly || initial ? Promise.resolve([]) : prisma.category.findMany({
        where: googlePlayCategoryWhere({ parentId: null }),
        orderBy: [{ order: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true, description: true, imageUrl: true },
      }),
      socialOnly || initial ? Promise.resolve([]) : prisma.product.groupBy({
        by: ["categoryId"],
        where: googlePlayProductWhere({ images: { some: {} } }),
        _count: { _all: true },
      }),
      catalogueOnly ? Promise.resolve([]) : prisma.storyGroup.findMany({
        where: googlePlayStoryGroupWhere({
          AND: [publicStoryGroupWhere(), { id: { notIn: [...HIDDEN_HOME_SHORTCUT_STORY_IDS] } }],
          items: { some: itemPolicy },
        }),
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        include: {
          review: { select: { rating: true, comment: true, customer: { select: { name: true } }, product: { select: { name: true } } } },
          items: {
            where: itemPolicy,
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          },
        },
      }),
      catalogueOnly ? Promise.resolve([]) : prisma.review.findMany({
        where: googlePlayReviewWhere({ comment: { not: null } }),
        orderBy: { createdAt: "desc" },
        take: 3,
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          customer: {
            select: {
              name: true,
              addresses: {
                take: 1,
                orderBy: { isDefault: "desc" },
                select: { city: true, state: true },
              },
            },
          },
        },
      }),
      apple ? Promise.resolve(null) : prisma.storeSettings.findFirst({ select: { homePresentation: true } }),
    ]);

    const counts = new Map(categoryCounts.map((entry) => [entry.categoryId, entry._count._all]));
    // Apple uses the bundled general-store presentation. Unreviewed web CMS
    // images/audio cannot silently enter this distribution channel.
    const presentation = getHomePresentation(new Date(), mobileDistribution() === "APP_STORE"
      ? {} : parseHomePresentationSettings(storeSettings?.homePresentation));
    const legacyIos = needsLegacyIosChristmasShelf(request.headers);
    if (legacyIos && !initial) sections.achadinhos = await getLegacyIosChristmasFinds(sections.especialNatal.map(p => p.id));
    const productSections = orderedHomeProductSections(HOME_SECTION_DEFINITIONS).map((definition) => ({
      id: definition.id,
      label: definition.label,
      title: definition.title,
      subtitle: definition.subtitle,
      route: definition.route,
      moreLabel: definition.moreLabel,
      badgeSeal: definition.badgeSeal === true,
      background: definition.background,
      products: sections[definition.key].map((product) => ({
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        promotionalPrice: product.promotionalPrice,
        stock: product.stock,
        images: product.images,
        variations: product.variations,
        badge: product.badge,
      })),
    }));

    const payload = {
      schemaVersion: 2,
      ...(apple ? { catalogCacheContract: "app-store-fresh-v1", catalogPhase: phase ?? "full" } : {}),
      homeCompatibility: { legacyIosChristmasFinds: legacyIos, editorialOrder: 'v2' },
      generatedAt: new Date().toISOString(),
      theme: {
        name: presentation.theme,
        seasonalDecoration: presentation.seasonalDecoration,
        logoUrl: presentation.logoUrl,
        storyLogoUrl: presentation.storyLogoUrl,
        headerColors: presentation.headerColors,
        ambientMusic: presentation.ambientMusic,
      },
      announcements: presentation.announcements,
      banners: presentation.banners,
      campaign: presentation.campaign,
      quickCategories: HOME_QUICK_CATEGORIES.filter((category) => category.playAllowed),
      categories: categories
        .map((category) => ({ ...category, mobileProductCount: counts.get(category.id) ?? 0 }))
        .filter((category) => category.mobileProductCount > 0),
      stories: stories.map(serializeStoryGroup),
      sections: productSections,
      benefits: HOME_BENEFITS,
      finalCta: HOME_FINAL_CTA,
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        comment: review.comment,
        customerName: review.customer.name,
        city: review.customer.addresses[0]?.city ?? null,
        state: review.customer.addresses[0]?.state ?? null,
        createdAt: review.createdAt.toISOString(),
      })),
    };

    const response = apiSuccess(toGooglePlayPublicData(payload));
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vary", "x-ka-platform, x-ka-home-editorial-order");
    return response;
  } catch (error) {
    console.error("[mobile-home] Failed to load Google Play home", error);
    return apiError("Erro ao carregar a home.", 500);
  }
}
