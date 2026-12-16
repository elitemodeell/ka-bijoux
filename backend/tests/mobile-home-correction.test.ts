import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  HOME_ANNOUNCEMENTS,
  getHomePresentation,
  HOME_QUICK_CATEGORIES,
  HOME_SECTION_DEFINITIONS,
} from "@/lib/home-content";
import { homePresentationSettingsSchema } from "@/lib/home-presentation-settings";
import { googlePlayCategoryWhere, googlePlayProductWhere } from "@/lib/google-play-distribution";

const repoRoot = path.resolve(process.cwd(), "..");
const source = (relativePath: string) =>
  readFileSync(path.join(repoRoot, relativePath), "utf8");

const homeRoute = source("backend/app/api/mobile/home/route.ts");
const mobileHome = source("mobile/app/(tabs)/index.tsx");
const mobileRootLayout = source("mobile/app/_layout.tsx");
const mobileBrand = source("mobile/components/home/brand.ts");
const mobileApi = source("mobile/services/api.ts");
const productCard = source("mobile/components/product/ProductCard.tsx");
const webProductCard = source("backend/components/loja/ProductCard.tsx");
const resilientProductImage = source(
  "mobile/components/product/ResilientProductImage.tsx"
);
const siteStories = source("backend/components/loja/KABijouxStories.tsx");
const seasonalAudio = source("mobile/components/home/SeasonalAudioControl.tsx");
const seasonalAudioPlayback = source("mobile/components/home/seasonalAudioPlayback.ts");
const seasonalAudioProvider = source("mobile/components/home/SeasonalAudioProvider.tsx");

describe("correção completa da Home mobile", () => {
  it("abre KA Stories pelo link de Stories e mantém browser e perfil como fallback", () => {
    expect(mobileBrand).toContain("instagramUsername = 'kabijoux_'");
    expect(mobileBrand).toContain("/stories/${instagramUsername}/");
    expect(mobileHome).not.toContain("instagramStoriesApi.getActive()");
    expect(mobileHome).toContain("Linking.openURL(instagramStoriesUrl)");
    expect(mobileHome).toContain("WebBrowser.openBrowserAsync(instagramStoriesUrl)");
    expect(mobileHome).toContain("Linking.openURL(instagramProfile)");
    expect(mobileHome).toContain('category.key === "OFFICIAL" ? void openInstagram() : openCategory(category)');
    expect(mobileHome).not.toContain("META_SYSTEM_USER_ACCESS_TOKEN");
    expect(siteStories).not.toContain('fetch("/api/instagram/stories"');
    expect(siteStories).toContain('category === "OFFICIAL"');
    expect(siteStories).toContain("window.location.assign(instagramStoriesUrl)");
  });

  it("usa o endpoint mobile dedicado", () => {
    expect(mobileApi).toContain("`${MOBILE_API_PREFIX}/home`");
  });

  it("não mantém banners paralelos no aplicativo", () => {
    expect(mobileHome).not.toMatch(/const\s+BANNERS\s*=/);
    expect(mobileHome).not.toContain("banner-ferias-com-estilo-mobile.webp");
  });

  it("não mantém stories de fallback no aplicativo", () => {
    expect(mobileHome).not.toMatch(/STORY_FALLBACK|HIGHLIGHT_COVERS/);
  });

  it("não mantém stories de conteúdo hardcoded no site", () => {
    expect(siteStories).not.toMatch(/fallbackGroups|demo-novidades|demo-promocoes/);
    expect(siteStories).toContain("setGroups(normalizeGroups(json.data))");
  });

  it("não mantém avaliações fictícias no aplicativo", () => {
    expect(mobileHome).not.toMatch(/Mariana Costa|Julia Fernandes|Ana Beatriz Lima/);
    expect(homeRoute).toContain("prisma.review.findMany");
  });

  it("centraliza os banners usados pelo site e pela API", () => {
    expect(source("backend/components/loja/KABijouxStories.tsx")).toContain("presentation.banners");
    expect(homeRoute).toContain("presentation.banners");
    expect(getHomePresentation(new Date("2026-11-25T12:00:00-03:00")).theme).toBe("christmas");
    expect(getHomePresentation(new Date("2026-12-27T12:00:00-03:00")).theme).toBe("default");
  });

  it("administra o tema sazonal, logos, cores, banners e música sem alteração mobile", () => {
    const settings = homePresentationSettingsSchema.parse({
      themeMode: "CHRISTMAS",
      logoUrl: "/images/brand/ka-bijoux-logo-natal.png",
      storyLogoUrl: "/images/brand/ka-bijoux-logo-natal-story.png",
      headerColors: ["#7a002e", "#51001f"],
      bannerUrls: ["/banners/one.webp", "/banners/two.webp", "/banners/three.webp"],
      ambientMusicEnabled: true,
    });
    const presentation = getHomePresentation(new Date("2026-07-01T12:00:00-03:00"), settings);
    expect(presentation.theme).toBe("christmas");
    expect(presentation.banners).toHaveLength(3);
    expect(presentation.logoUrl).toBe(settings.logoUrl);
    expect(presentation.storyLogoUrl).toBe(settings.storyLogoUrl);
    expect(presentation.ambientMusic.enabled).toBe(true);
    expect(homeRoute).toContain("storeSettings.findFirst({ select: { homePresentation: true } })");
    expect(source("backend/app/api/admin/settings/route.ts")).toContain("homePresentationSettingsSchema.safeParse");
  });

  it("mantém o tema padrão seguro e não ativa música sazonal fora do Natal", () => {
    const presentation = getHomePresentation(new Date("2026-07-01T12:00:00-03:00"), {
      themeMode: "DEFAULT",
      ambientMusicEnabled: true,
    });
    expect(presentation.theme).toBe("default");
    expect(presentation.logoUrl).toBe("");
    expect(presentation.ambientMusic.enabled).toBe(false);
    expect(presentation.storyLogoUrl).toBe("/images/brand/ka-bijoux-logo-story-icon.png");
  });

  it("não aceita URLs inseguras para imagens nem música sazonal", () => {
    expect(homePresentationSettingsSchema.safeParse({ ambientMusicUrl: "http://untrusted.example/music.mp3" }).success).toBe(false);
    expect(homePresentationSettingsSchema.safeParse({ logoUrl: "//untrusted.example/logo.png" }).success).toBe(false);
    expect(homePresentationSettingsSchema.safeParse({ ambientMusicUrl: "https://media.example/music.mp3" }).success).toBe(true);
  });

  it("reproduz música ambiente só no tema sazonal, respeita silêncio e pausa em segundo plano", () => {
    expect(mobileRootLayout).toContain("<SeasonalAudioProvider>");
    expect(mobileRootLayout).toContain("</SeasonalAudioProvider>");
    expect(seasonalAudio).not.toContain("useAudioPlayer(");
    expect(seasonalAudioProvider.match(/useAudioPlayer\(/g)).toHaveLength(1);
    expect(seasonalAudioProvider).toContain("PREFERENCE_KEY");
    expect(seasonalAudio).toContain("if (!available) return null");
    expect(seasonalAudioProvider).toContain("configuration.available && enabled === true");
    expect(seasonalAudioProvider).toContain("playsInSilentMode: false");
    expect(seasonalAudioProvider).toContain("shouldPlayInBackground: false");
    expect(seasonalAudioProvider).toContain('interruptionMode: "mixWithOthers"');
    expect(seasonalAudioProvider).toContain("AppState.addEventListener");
    expect(seasonalAudioProvider).toContain('AsyncStorage.setItem(PREFERENCE_KEY, next ? "on" : "off")');
    expect(seasonalAudioPlayback).toContain("Math.max(0, Math.min(0.08");
    expect(seasonalAudioPlayback).toContain("this.player.loop = true");
    expect(source("mobile/assets/audio/LICENSE.txt")).toContain("CC0 1.0");
  });

  it("mantém favoritos de produto separados e atualiza a conta ao autenticar", () => {
    const favoritesRoute = source("backend/app/api/mobile/favorites/route.ts");
    const productScreen = source("mobile/app/produto/[id].tsx");
    expect(favoritesRoute).toContain("customerId: customer.id");
    expect(favoritesRoute).toContain("customerId_productId");
    expect(mobileHome).toContain("setFavoriteIds({})");
    expect(productScreen).toContain("if (!customer || !product)");
    expect(productScreen).toContain("setFavoriteId(null)");
  });

  it("centraliza as mensagens usadas pelo site e pela API", () => {
    expect(source("backend/components/loja/AnnouncementBar.tsx")).toContain("HOME_ANNOUNCEMENTS");
    expect(homeRoute).toContain("presentation.announcements");
    expect(HOME_ANNOUNCEMENTS.length).toBeGreaterThan(0);
  });

  it("todos os banners canônicos são próprios para a Play Store", () => {
    expect(JSON.stringify(getHomePresentation(new Date("2026-11-25T12:00:00-03:00")).banners)).not.toMatch(/sex[-_ ]?shop|lingerie|adulto|er[oó]tico/i);
  });

  it("remove a categoria adulta dos atalhos móveis", () => {
    const allowed = HOME_QUICK_CATEGORIES.filter((item) => item.playAllowed);
    expect(allowed.some((item) => /sex|lingerie|adult/i.test(item.href))).toBe(false);
    expect(homeRoute).toContain("filter((category) => category.playAllowed)");
  });

  it("filtra categorias por PLAY_ALLOWED no servidor", () => {
    const where = JSON.stringify(googlePlayCategoryWhere());
    expect(where).toContain("PLAY_ALLOWED");
    expect(where).toContain("GOOGLE_PLAY");
    expect(where).toContain("lingerie");
    expect(where).toContain("sex-shop");
  });

  it("filtra produtos por PLAY_ALLOWED no servidor", () => {
    const where = JSON.stringify(googlePlayProductWhere());
    expect(where).toContain("PLAY_ALLOWED");
    expect(where).toContain("GOOGLE_PLAY");
  });

  it("filtra stories e itens no servidor", () => {
    expect(homeRoute).toContain("googlePlayStoryGroupWhere");
    expect(homeRoute).toContain("googlePlayStoryItemWhere");
    expect(homeRoute).toContain("HIDDEN_HOME_SHORTCUT_STORY_IDS");
    expect(source("backend/app/api/stories/route.ts")).toContain("HIDDEN_HOME_SHORTCUT_STORY_IDS");
  });

  it("não substitui capas publicadas por artes genéricas baseadas no título", () => {
    expect(mobileHome).not.toContain("storyArtwork");
    expect(mobileHome).toContain("thumbnail(resolveUrl(cover), 256)");
    expect(mobileHome).toContain("STORY_CATEGORIES.map");
    expect(mobileHome).toContain("/images/brand/ka-bijoux-logo-story-icon.png");
  });

  it("usa listas virtualizadas em cascata com duas colunas independentes", () => {
    const searchScreen = source("mobile/app/(tabs)/busca.tsx");
    const productList = source("mobile/app/produtos/index.tsx");
    const favorites = source("mobile/app/favoritos/index.tsx");
    for (const screen of [searchScreen, productList, favorites]) {
      expect(screen).toContain('@shopify/flash-list');
      expect(screen).toContain("masonry");
      expect(screen).toContain("numColumns={2}");
      expect(screen).not.toContain('width: "31%"');
    }
  });

  it("retorna vitrines na ordem da loja", () => {
    const expected = [
      "especial-de-natal",
      "ofertas-relampago",
      "achadinhos",
      "novidades",
      "mais-vendidos",
      "para-presentear",
      "beleza-autocuidado",
    ];
    expect(HOME_SECTION_DEFINITIONS.map((section) => section.id)).toEqual(expected);
    expect(homeRoute).toContain("orderedHomeProductSections(HOME_SECTION_DEFINITIONS).map");
  });

  it("site e endpoint usam a mesma definição de títulos e selos", () => {
    const siteHome = source("backend/app/(loja)/page.tsx");
    expect(siteHome).toContain("HOME_SECTION_DEFINITIONS");
    expect(siteHome).not.toContain("pickHomeBadge");
    expect(siteHome).not.toContain("TESTIMONIALS");
    expect(siteHome).toContain("MarketplaceCampaignCard");
    expect(homeRoute).not.toContain("pickHomeBadge");
    expect(homeRoute).toContain("badge: product.badge");
  });

  it("mantém a ordem compacta da Home antes das vitrines", () => {
    const homeScreen = mobileHome.slice(mobileHome.indexOf("export default function HomeScreen"));
    const blockPlan = homeScreen.slice(homeScreen.indexOf("const homeBlocks"));
    const markers = [
      '{ key: "hero"',
      '{ key: "stories"',
      '{ key: "quick"',
      'type: "products"',
    ];
    let previous = -1;
    for (const marker of markers) {
      const current = blockPlan.indexOf(marker);
      expect(current).toBeGreaterThan(previous);
      previous = current;
    }
    expect(mobileHome).not.toContain("function SpecialArea(");
    expect(siteStories).not.toContain("SexShopMobileAccess");
  });

  it("mantém seis atalhos reais na Home, em ordem e sem duplicar a seção de Stories", () => {
    expect(HOME_QUICK_CATEGORIES).toHaveLength(6);
    expect(new Set(HOME_QUICK_CATEGORIES.map((category) => category.href)).size).toBe(6);
    expect(mobileHome).toContain("const HIDDEN_HOME_STORY_SHORTCUTS");
    expect(mobileHome).toContain("HIDDEN_HOME_STORY_SHORTCUTS.has(story.id)");
  });

  it("valida a curadoria no servidor e invalida o cache imediatamente após salvar", () => {
    const curadoria = source("backend/app/api/admin/home-curation/route.ts");
    expect(curadoria).toContain("await requireAdmin(req)");
    expect(curadoria).toContain(".max(30)");
    expect(curadoria).toContain('slug: { not: "sex-shop" }');
    expect(curadoria).toContain('revalidateTag("ka-home-sections", { expire: 0 })');
  });

  it("usa o mesmo seletor de vitrines no site e no mobile", () => {
    expect(source("backend/app/(loja)/page.tsx")).toContain("getHomeSections()");
    expect(homeRoute).toContain("getHomeSections({ googlePlay: true })");
  });

  it("carrega somente uma quantidade controlada por vitrine", () => {
    const helper = source("backend/lib/home-sections.ts");
    expect(helper).toContain("ofertasRelampago: takeSection(promo, 8, false)");
    expect(helper).toContain("const especialNatal = takeSection(prioritizeInitialChristmas(christmas), CHRISTMAS_HOME_SIZE, false)");
    expect(helper).toContain("const novidades = takeSection(newProducts, 8)");
    expect(helper).toContain("const maisVendidos = takeSection(featured, 10, false)");
    expect(helper).toContain("extra.soldCount = { gt: 0 }");
    expect(helper).toContain("limit: 150, christmas: false");
  });

  it("implementa cache controlado e atualização em segundo plano", () => {
    expect(mobileHome).toContain("AsyncStorage.getItem(CACHE_KEY)");
    expect(mobileHome).toContain("AsyncStorage.setItem(CACHE_KEY");
    expect(homeRoute).toContain("private, no-store");
    expect(homeRoute).toContain("x-ka-platform, x-ka-home-editorial-order");
  });

  it("cancela requisições ao desmontar e ao recarregar", () => {
    expect(mobileHome).toContain("new AbortController()");
    expect(mobileHome).toContain("activeController.current?.abort()");
  });

  it("possui retry automático e ação manual", () => {
    expect(mobileHome).toContain("setTimeout(resolve, 500)");
    expect(mobileHome).toContain("Tentar novamente");
  });

  it("possui skeleton e estado offline", () => {
    expect(mobileHome).toContain("function HomeSkeleton");
    expect(mobileHome).toContain("Sem conexão");
    expect(mobileHome).toContain("cloud-offline-outline");
  });

  it("mantém o cabeçalho fora da área rolável", () => {
    const homeScreen = mobileHome.slice(mobileHome.indexOf("export default function HomeScreen"));
    expect(homeScreen.indexOf("<Header itemCount")).toBeLessThan(homeScreen.indexOf("<FlatList"));
  });

  it("bloqueia links adultos antes da navegação", () => {
    expect(mobileHome).toContain("function isSafeStoreHref");
    expect(mobileHome).toContain("allowedCategorySlugs.has(category)");
    expect(mobileHome).toContain("allowedCategorySlugs.has(slug)");
    expect(mobileHome).toContain("if (!isSafeStoreHref(href, allowedCategorySlugs)) return");
  });

  it("cards exibem foto comercial e ação circular de carrinho sem botão largo", () => {
    expect(productCard).toContain("ResilientProductImage");
    expect(resilientProductImage).toContain('cachePolicy={privatePhoto ? "memory" : "memory-disk"}');
    expect(productCard).toContain("Esgotado");
    expect(productCard).toContain("catalogPriceParts(displayPrice)");
    expect(productCard).toContain("priceParts.fraction");
    expect(productCard).toContain("disabled={!isAvailable || cartAction !== null}");
    expect(resilientProductImage).toContain('contentFit={contentFit}');
    expect(productCard).toContain("product.badge");
    expect(productCard).toContain("styles.floatingCart");
    expect(productCard).toContain("event.stopPropagation(); void handleCartAction();");
    expect(productCard).toContain("await addItem(product.id, 1)");
    expect(productCard).toContain("if (hasVariations)");
    expect(productCard).not.toContain("Comprar agora");
    expect(productCard).not.toContain("style={[styles.addButton,");
  });

  it("preserva a apresentação compacta do card web", () => {
    expect(webProductCard).toContain('className="relative w-full overflow-hidden bg-white"');
    expect(webProductCard).toContain('"block h-auto w-full object-contain"');
    expect(webProductCard).toContain('style={imageAspectRatio ? { aspectRatio: imageAspectRatio } : undefined}');
    expect(webProductCard).toContain("ProductFavoriteButton");
    expect(webProductCard).toContain("onClick={handleAddToCart}");
    expect(webProductCard).not.toContain("className={`ka-btn mt-1.5");
  });
});
