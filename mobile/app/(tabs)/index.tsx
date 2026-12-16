import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  useWindowDimensions,
  Alert,
  Text as NativeText,
  type TextProps,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { canPersistHomeCatalog } from "@/lib/distribution";
import { PUBLIC_HOME_CACHE_KEY, validPublicHome } from '@/lib/public-home-cache';
import { homeShortcuts } from "@/lib/home-shortcuts";
import { traceFirst, measureFrames } from "@/lib/performance-trace";
import { orderedHomeProductSections } from '@ka-bijoux/shared';
import { useFonts } from "expo-font";
import * as WebBrowser from "expo-web-browser";
import { categoryArtwork, instagramProfile, instagramStoriesUrl, thumbnail } from "@/components/home/brand";
import { SeasonalAudioControl } from "@/components/home/SeasonalAudioControl";
import { Image, type ImageSource } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useVideoPlayer, VideoView } from "expo-video";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { ProductCard } from "@/components/product/ProductCard";
import { MasonryColumns, masonryImageAspectRatio } from "@/components/product/MasonryColumns";
import { Colors, BorderRadius, Shadows } from "@/constants/theme";
import { favoritesApi, homeApi, storeLikesApi } from "@/services/api";
import { useAuthStore } from "@/stores/authStore";
import { useCartStore } from "@/stores/cartStore";
import type {
  HomeBanner,
  HomeCategory,
  HomeProductSection,
  HomeQuickCategory,
  HomeStory,
  HomeStoryItem,
  MobileHomePayload,
} from "@/types/home";

const SITE = process.env.EXPO_PUBLIC_API_URL ?? "https://kabijoux.com.br";
const CACHE_KEY = PUBLIC_HOME_CACHE_KEY;
const HIDDEN_HOME_STORY_SHORTCUTS = new Set([
  "story-novidades",
  "story-promocoes",
  "story-lancamentos",
  "story-ofertas",
]);
function Text({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[{ fontFamily: 'Inter' }, style]} />;
}

function resolveUrl(value?: string | null): string | null;
function resolveUrl(value?: number | ImageSource | null): number | ImageSource | null;
function resolveUrl(value?: string | number | ImageSource | null): string | number | ImageSource | null;
function resolveUrl(value?: string | number | ImageSource | null) {
  if (!value) return null;
  if (typeof value !== "string") return value;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE}${value.startsWith("/") ? value : `/${value}`}`;
}

async function openInstagram() {
  try {
    // A entrada genérica deixa o Instagram escolher o primeiro story não visto.
    await Linking.openURL(instagramStoriesUrl);
  } catch {
    try {
      await WebBrowser.openBrowserAsync(instagramStoriesUrl).catch(() => Linking.openURL(instagramProfile));
    } catch {
      Alert.alert("Instagram", "Não foi possível abrir o Instagram. Tente novamente.");
    }
  }
}

function isSafeStoreHref(value: string | null | undefined, allowedCategorySlugs: Set<string>) {
  if (!value) return false;
  try {
    const parsed = new URL(value, SITE);
    const pathname = parsed.pathname;
    if (pathname === "/acesso-18" || pathname === '/sex-shop') return parsed.origin === SITE;
    if (pathname.startsWith("/(tabs)/")) return true;
    if (pathname === "/entrega") return parsed.origin === SITE && Boolean(parsed.searchParams.get("productId"));
    if (pathname === "/produtos") {
      const category = parsed.searchParams.get("category") ?? parsed.searchParams.get("cat");
      return !category || allowedCategorySlugs.has(category);
    }
    if (pathname.startsWith("/produto/")) return true;
    if (pathname.startsWith("/categoria/")) {
      const slug = pathname.split("/")[2];
      return Boolean(slug && allowedCategorySlugs.has(slug));
    }
  } catch {
    return false;
  }
  return false;
}

function toMobileRoute(href: string) {
  if (href.startsWith("/categoria/")) {
    const [path, search] = href.split("?", 2);
    const [, , category, subcategory] = path.split("/");
    const params = new URLSearchParams(search);
    if (category) params.set("category", category);
    if (subcategory) params.set("subcategory", subcategory);
    return `/produtos?${params.toString()}`;
  }
  return href;
}

function isHomePayload(value: unknown): value is MobileHomePayload {
  if (!value || typeof value !== "object") return false;
  const payload = value as Partial<MobileHomePayload>;
  return (
    payload.schemaVersion === 2 &&
    Array.isArray(payload.banners) &&
    Array.isArray(payload.stories) &&
    Array.isArray(payload.categories) &&
    Array.isArray(payload.sections) &&
    Boolean(payload.finalCta)
  );
}

function Header({ itemCount, favoriteCount, theme, onNavigate }: {
  itemCount: number;
  favoriteCount: number;
  theme?: MobileHomePayload["theme"];
  onNavigate: (href: string) => void;
}) {
  const openSearch = () => onNavigate("/(tabs)/busca");
  const headerColors = theme?.seasonalDecoration
    ? ["#700019", "#700019"] as const
    : theme?.headerColors ?? ["#7a002e", "#51001f"];
  const logo = theme?.seasonalDecoration
    ? theme.logoUrl && theme.logoUrl !== "/images/brand/ka-bijoux-logo-natal.png"
      ? resolveUrl(theme.logoUrl)
      : require("../../assets/brand/ka-bijoux-logo-natal.png")
    : theme?.logoUrl
      ? resolveUrl(theme.logoUrl)
      : null;
  return (
    <LinearGradient colors={[headerColors[0], theme?.seasonalDecoration ? "#880020" : "#a60043", headerColors[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
      <View style={[styles.headerTopRow, theme?.seasonalDecoration && styles.headerTopRowSeasonal]}>
        <TouchableOpacity style={[styles.headerButton, styles.headerSideAction]} accessibilityLabel="Abrir categorias" onPress={() => onNavigate("/(tabs)/categorias")}>
          <Ionicons name="menu-outline" size={27} color="#fff" />
        </TouchableOpacity>
        <View pointerEvents="none" style={styles.wordmark} accessibilityLabel="KA Bijoux">
          {logo ? <Image source={logo} style={styles.seasonalLogo} contentFit="contain" cachePolicy="memory-disk" accessibilityLabel="Logomarca natalina KA Bijoux" /> : <>
            <Text style={styles.wordmarkKa}>KA</Text><Text style={styles.wordmarkBijoux}>Bijoux</Text>
          </>}
        </View>
        <View style={[styles.headerActions, styles.headerSideAction]}>
          <TouchableOpacity style={styles.headerButton} accessibilityLabel="Pesquisar produtos" onPress={openSearch}>
            <Ionicons name="search-outline" size={23} color="#fff" />
          </TouchableOpacity>
          {theme?.seasonalDecoration ? <SeasonalAudioControl available={theme.ambientMusic?.enabled === true} url={theme.ambientMusic?.url} volume={theme.ambientMusic?.volume} /> : null}
        <TouchableOpacity style={styles.headerButton} accessibilityLabel="Abrir favoritos" onPress={() => onNavigate("/favoritos")}>
            <Ionicons name="heart-outline" size={23} color="#fff" />
            {favoriteCount > 0 ? <View style={styles.headerBadge}><Text style={styles.headerBadgeText}>{Math.min(favoriteCount, 99)}</Text></View> : null}
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerButton} accessibilityLabel="Abrir carrinho" onPress={() => onNavigate("/(tabs)/carrinho")}>
            <Ionicons name="cart-outline" size={23} color="#fff" />
            {itemCount > 0 ? <View style={styles.headerBadge}><Text style={styles.headerBadgeText}>{Math.min(itemCount, 99)}</Text></View> : null}
        </TouchableOpacity>
        </View>
      </View>
      <Pressable
        testID="home-search-bar"
        onPress={openSearch}
        style={({ pressed }) => [styles.searchShell, pressed && styles.searchShellPressed]}
        android_ripple={{ color: "#ffe0e8" }}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Buscar produtos, categorias e mais"
        accessibilityHint="Abre a pesquisa para digitar o que você procura"
      >
        <View pointerEvents="none" style={styles.searchContent}>
          <Ionicons name="search-outline" size={19} color="#6f5962" />
          <Text numberOfLines={1} style={styles.searchPlaceholder}>Buscar produtos, categorias e mais...</Text>
        </View>
      </Pressable>
    </LinearGradient>
  );
}

function StoreLoveButton() {
  const router = useRouter();
  const customer = useAuthStore((state) => state.customer);
  const [count, setCount] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loginPromptVisible, setLoginPromptVisible] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const countLabel = count === null
    ? "Carregando…"
    : count === 1
      ? "1 pessoa ama a KA"
      : `${new Intl.NumberFormat("pt-BR").format(count)} pessoas amam a KA`;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await storeLikesApi.get();
        if (active) {
          setCount(response.data.data.count);
          setLiked(response.data.data.liked);
        }
      } catch {
        if (active) setCount(null);
      }
    })();
    return () => { active = false; };
  }, [customer?.id]);

  const toggle = async () => {
    if (count === null || saving) return;
    if (!customer) {
      setLoginPromptVisible(true);
      return;
    }
    const previous = { liked, count };
    const next = !liked;
    setSaving(true);
    setLiked(next);
    setCount(Math.max(0, count + (next ? 1 : -1)));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.08, useNativeDriver: true, speed: 34 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 28 }),
    ]).start();
    try {
      const response = await storeLikesApi.set(next);
      setCount(response.data.data.count);
      setLiked(response.data.data.liked);
    } catch {
      setLiked(previous.liked);
      setCount(previous.count);
      Alert.alert("Amor pela KA", "Não foi possível salvar sua curtida. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const openAuth = (route: "/(auth)/cadastro" | "/(auth)/login") => {
    setLoginPromptVisible(false);
    router.push(route);
  };

  return <>
    <TouchableOpacity onPress={() => void toggle()} disabled={count === null || saving}
      accessibilityRole="button" accessibilityState={{ selected: liked, disabled: saving || count === null }}
      accessibilityLabel={liked ? `Amor enviado! ${countLabel}. Toque para retirar a curtida.` : `Deixe seu amor. ${countLabel}.`}
      style={styles.storeLove}>
      <Animated.View style={styles.storeLoveHeartWrap}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons name={liked ? "heart" : "heart-outline"} size={25} color={Colors.primary} />
        </Animated.View>
      </Animated.View>
      <View style={styles.storeLoveCopy}>
        <Text numberOfLines={1} style={styles.storeLoveLabel}>{liked ? "Amor enviado!" : "Deixe seu amor"}</Text>
        <Text numberOfLines={1} style={styles.storeLoveCountText}>{countLabel}</Text>
      </View>
    </TouchableOpacity>
    <Modal transparent visible={loginPromptVisible} animationType="fade" onRequestClose={() => setLoginPromptVisible(false)}>
      <View style={styles.storeLovePromptBackdrop}>
        <View style={styles.storeLovePromptCard}>
          <View style={styles.storeLovePromptIcon}>
            <Ionicons name="heart" size={31} color={Colors.primary} />
          </View>
          <Text style={styles.storeLovePromptTitle}>Deixe seu amor pela KA! ❤️</Text>
          <Text style={styles.storeLovePromptText}>Entre na sua conta ou cadastre-se para demonstrar seu carinho pela KA Bijoux.</Text>
          <TouchableOpacity style={styles.storeLovePromptPrimary} onPress={() => openAuth("/(auth)/cadastro")} accessibilityRole="button">
            <LinearGradient colors={[Colors.primary, "#d63067"]} style={styles.storeLovePromptPrimaryFill}>
              <Text style={styles.storeLovePromptPrimaryText}>Criar minha conta</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={styles.storeLovePromptSecondary} onPress={() => openAuth("/(auth)/login")} accessibilityRole="button">
            <Text style={styles.storeLovePromptSecondaryText}>Já tenho conta</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.storeLovePromptLater} onPress={() => setLoginPromptVisible(false)} accessibilityRole="button">
            <Text style={styles.storeLovePromptLaterText}>Agora não</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  </>;
}

function HeroCarousel({ banners, onNavigate }: { banners: HomeBanner[]; onNavigate: (href: string) => void }) {
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.max(0, windowWidth - 24);
  const [activeIndex, setActiveIndex] = useState(0);
  const carouselRef = useRef<FlatList<HomeBanner>>(null);
  const physicalIndex = useRef(banners.length > 1 ? 1 : 0);
  const interacting = useRef(false);
  const carouselItems = useMemo(
    () => banners.length > 1 ? [banners[banners.length - 1], ...banners, banners[0]] : banners,
    [banners],
  );

  useEffect(() => {
    physicalIndex.current = banners.length > 1 ? 1 : 0;
    setActiveIndex(0);
    requestAnimationFrame(() => carouselRef.current?.scrollToIndex({ index: physicalIndex.current, animated: false }));
  }, [banners, width]);

  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => {
      if (interacting.current) return;
      const nextPhysicalIndex = physicalIndex.current + 1;
      const firstSource = resolveUrl(banners[0].mobileImage || banners[0].image);
      if (physicalIndex.current === banners.length && typeof firstSource === "string") {
        void Image.prefetch(firstSource, "memory-disk");
      }
      carouselRef.current?.scrollToIndex({ index: nextPhysicalIndex, animated: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [banners]);

  const settleAt = useCallback((nextPhysicalIndex: number) => {
    if (banners.length < 2) {
      setActiveIndex(0);
      return;
    }
    physicalIndex.current = nextPhysicalIndex;
    if (nextPhysicalIndex === 0) {
      setActiveIndex(banners.length - 1);
      physicalIndex.current = banners.length;
      requestAnimationFrame(() => carouselRef.current?.scrollToIndex({ index: banners.length, animated: false }));
      return;
    }
    if (nextPhysicalIndex === banners.length + 1) {
      setActiveIndex(0);
      physicalIndex.current = 1;
      requestAnimationFrame(() => carouselRef.current?.scrollToIndex({ index: 1, animated: false }));
      return;
    }
    setActiveIndex(nextPhysicalIndex - 1);
  }, [banners.length]);

  if (!banners.length) return null;
  return (
    <LinearGradient colors={["#700019", "#a00029", "#dc365e", "#fff7f9"]} locations={[0, 0.48, 0.77, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.heroWrap}>
      <FlatList
        ref={carouselRef}
        data={carouselItems}
        style={[styles.heroCarousel, { width }]}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={banners.length > 1 ? 1 : 0}
        initialNumToRender={3}
        maxToRenderPerBatch={2}
        windowSize={3}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        keyExtractor={(banner, index) => `${banner.id}-${index}`}
        onScrollBeginDrag={() => { interacting.current = true; }}
        onScrollEndDrag={() => { interacting.current = false; }}
        onMomentumScrollEnd={(event) => {
          interacting.current = false;
          settleAt(Math.round(event.nativeEvent.contentOffset.x / width));
        }}
        renderItem={({ item: banner, index }) => (
          <TouchableOpacity
            style={[styles.heroSlide, { width }]}
            accessibilityLabel={`${banner.title}. ${banner.cta}`}
            activeOpacity={0.94}
            onPress={() => onNavigate(banner.href)}
          >
            <Image
              source={resolveUrl(banner.mobileImage || banner.image)}
              style={[StyleSheet.absoluteFill, styles.heroBackdropImage]}
              contentFit="cover"
              blurRadius={18}
              cachePolicy="memory-disk"
              priority={index <= 2 ? "high" : "normal"}
            />
            <Image
              source={resolveUrl(banner.mobileImage || banner.image)}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              cachePolicy="memory-disk"
              priority={index <= 2 ? "high" : "normal"}
              transition={180}
              enforceEarlyResizing
              onDisplay={()=>traceFirst('home.first_banner_image')}
            />
          </TouchableOpacity>
        )}
      />
      <View style={styles.dots}>
        {banners.map((banner, index) => (
          <View key={banner.id} style={[styles.dot, index === activeIndex && styles.dotActive]} />
        ))}
      </View>
    </LinearGradient>
  );
}

function StoryViewer({ story, onClose, onNavigate }: {
  story: HomeStory | null;
  onClose: () => void;
  onNavigate: (href: string) => void;
}) {
  const [itemIndex, setItemIndex] = useState(0);
  const item = story?.items[itemIndex] ?? null;
  const videoSource = item?.type === "video" ? resolveUrl(item.src || item.mediaUrl) : null;
  const player = useVideoPlayer(videoSource, (instance) => {
    instance.loop = false;
    instance.play();
  });

  useEffect(() => setItemIndex(0), [story?.id]);

  const goNext = () => {
    if (!story) return;
    if (itemIndex + 1 >= story.items.length) onClose();
    else setItemIndex((current) => current + 1);
  };

  return (
    <Modal visible={Boolean(story)} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.storyModal}>
        <SafeAreaView style={styles.storySafe}>
          <View style={styles.storyTop}>
            <Text style={styles.storyModalTitle} numberOfLines={1}>{story?.title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.storyClose}>
              <Ionicons name="close" size={25} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.storyProgress}>
            {story?.items.map((storyItem, index) => (
              <View key={storyItem.id} style={[styles.storyProgressBar, index <= itemIndex && styles.storyProgressActive]} />
            ))}
          </View>
          <View style={styles.storyMedia}>
            {item?.type === "video" ? (
              <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />
            ) : item ? (
              <>
                <Image
                  source={resolveUrl(item.src || item.mediaUrl)}
                  style={[StyleSheet.absoluteFill, styles.storyMediaBackground]}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View style={[StyleSheet.absoluteFill, styles.storyMediaShade]} />
                <Image
                  source={resolveUrl(item.src || item.mediaUrl)}
                  style={StyleSheet.absoluteFill}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={140}
                />
              </>
            ) : (
              <View style={styles.storyUnavailable}>
                <Ionicons name="image-outline" size={42} color="#fff" />
                <Text style={styles.storyUnavailableText}>Story indisponível.</Text>
              </View>
            )}
          </View>
          {item?.text ? <Text style={styles.storyText}>{item.text}</Text> : null}
          {story?.review ? <View style={styles.storyReviewCard}>
            <Text style={styles.storyReviewStars}>{"★".repeat(story.review.rating)}{"☆".repeat(5 - story.review.rating)}</Text>
            {story.review.comment ? <Text style={styles.storyReviewQuote}>“{story.review.comment}”</Text> : null}
            <Text style={styles.storyReviewByline}>{story.review.customerName} · Compra verificada · {story.review.productName}</Text>
          </View> : null}
          <View style={styles.storyActions}>
            {itemIndex > 0 ? (
              <TouchableOpacity style={styles.storyNavButton} onPress={() => setItemIndex((current) => current - 1)}>
                <Ionicons name="arrow-back" size={20} color="#fff" />
                <Text style={styles.storyNavText}>Anterior</Text>
              </TouchableOpacity>
            ) : <View />}
            {item?.link || item?.linkUrl ? (
              <TouchableOpacity
                style={styles.storyLinkButton}
                onPress={() => {
                  const href = item?.link || item?.linkUrl;
                  if (href) onNavigate(href);
                  onClose();
                }}
              >
                <Text style={styles.storyLinkText}>{item?.buttonText || "Ver produtos"}</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity style={styles.storyNavButton} onPress={goNext}>
              <Text style={styles.storyNavText}>{story && itemIndex + 1 >= story.items.length ? "Fechar" : "Próximo"}</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const STORY_CATEGORIES = [
  { key: "OFFICIAL", label: "KA Stories", icon: "storefront-outline" as const },
  { key: "CUSTOMER", label: "Clientes", icon: "people-outline" as const },
  { key: "REVIEW", label: "Avaliações", icon: "star-outline" as const },
  { key: "HIGHLIGHT", label: "Destaques", icon: "sparkles-outline" as const },
] as const;

function Stories({ stories, logoUrl, onOpen }: { stories: HomeStory[]; logoUrl?: string; onOpen: (story: HomeStory) => void }) {
  const [emptyCategory, setEmptyCategory] = useState<string | null>(null);
  const openCategory = (category: typeof STORY_CATEGORIES[number]) => {
    const groups = stories.filter((story) => (story.category ?? "OFFICIAL") === category.key && !HIDDEN_HOME_STORY_SHORTCUTS.has(story.id));
    const items = groups.flatMap((group) => group.items);
    if (!items.length) {
      setEmptyCategory(category.label);
      return;
    }
    onOpen({ ...groups[0], id: `story-category-${category.key}`, title: category.label, items });
  };

  return <View style={styles.storiesSection}>
    <View style={styles.storyHeadingRow}>
      <View style={styles.storyHeadingGroup}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.storyHeading}>Stories da</Text>
        <Text numberOfLines={1} style={styles.storyHeadingKa}>KA</Text>
      </View>
      <StoreLoveButton />
    </View>
    <View style={styles.storyList}>
      {STORY_CATEGORIES.map((category) => {
        const group = stories.find((story) => (story.category ?? "OFFICIAL") === category.key && story.items.length > 0);
        const cover = group?.cover || group?.coverImageUrl;
        return <TouchableOpacity key={category.key} style={styles.storyItem}
          onPress={() => category.key === "OFFICIAL" ? void openInstagram() : openCategory(category)}
          accessibilityLabel={category.key === "OFFICIAL" ? "Abrir KA Stories no Instagram oficial" : `Abrir ${category.label}`}>
          <LinearGradient colors={["#ffc34d", "#ff7a37", "#ff0050", "#cc003d"]} locations={[0, 0.34, 0.68, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.storyRing}>
            <View style={styles.storyInner}>
              {cover ? <Image source={thumbnail(resolveUrl(cover), 256)} style={styles.storyCover} contentFit="cover" cachePolicy="memory-disk" />
                : category.key === "OFFICIAL" ? <Image source={logoUrl === "/images/brand/ka-bijoux-logo-natal-story.png" ? require("../../assets/brand/ka-bijoux-logo-natal-story.png") : logoUrl ? resolveUrl(logoUrl) : resolveUrl('/images/brand/ka-bijoux-logo-story-icon.png')} style={styles.storyCover} contentFit="contain" cachePolicy="memory-disk" />
                : <Ionicons name={category.icon} size={28} color={Colors.primary} style={styles.storyEmptyIcon} />}
            </View>
          </LinearGradient>
          <Text style={styles.storyLabel}>{category.label}</Text>
        </TouchableOpacity>;
      })}
    </View>
    <Modal transparent visible={Boolean(emptyCategory)} animationType="fade" onRequestClose={() => setEmptyCategory(null)}>
      <View style={styles.emptyStoryBackdrop}>
        <View style={styles.emptyStoryCard}>
          <TouchableOpacity style={styles.emptyStoryClose} onPress={() => setEmptyCategory(null)} accessibilityLabel="Fechar">
            <Ionicons name="close" size={21} color={Colors.primary} />
          </TouchableOpacity>
          <Image source={logoUrl === "/images/brand/ka-bijoux-logo-natal-story.png" ? require("../../assets/brand/ka-bijoux-logo-natal-story.png") : logoUrl ? resolveUrl(logoUrl) : resolveUrl('/images/brand/ka-bijoux-logo-story-icon.png')} style={styles.emptyStoryLogo} contentFit="contain" />
          <Text style={styles.emptyStoryTitle}>{emptyCategory}</Text>
          <Text style={styles.emptyStoryText}>Ainda não há conteúdo publicado nesta seção. Volte em breve para conferir as novidades da KA Bijoux.</Text>
        </View>
      </View>
    </Modal>
  </View>;
}

function QuickCategories({ categories, onNavigate }: { categories: HomeQuickCategory[]; onNavigate: (href: string) => void }) {
  const { width } = useWindowDimensions();
  if (!categories.length) return null;
  const shortcuts = homeShortcuts(categories, Platform.OS);
  const icons: Partial<Record<HomeQuickCategory["icon"], ImageSource>> = {
    sparkles: require("@/assets/home/shortcuts-3d/01-novidades.webp"),
    tag: require("@/assets/home/shortcuts-3d/02-promocoes.webp"),
    new: require("@/assets/home/shortcuts-3d/03-lancamentos.webp"),
    diamond: require("@/assets/home/shortcuts-3d/04-bijuterias.webp"),
    phone: require("@/assets/home/shortcuts-3d/05-capinhas.webp"),
    grid: require("@/assets/home/shortcuts-3d/06-categorias.webp"),
  };
  return <View style={styles.quickSection}>
    <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
      {shortcuts.map((category, index) => <TouchableOpacity key={category.href} style={[styles.quickCard, index < shortcuts.length - 1 && styles.quickCardDivider, category.icon === "adult" && { alignSelf: "stretch" }]}
        accessibilityRole="button" accessibilityLabel={`Abrir ${category.label}. ${category.description}`} onPress={() => onNavigate(category.href)}>
        {category.icon === "adult" ? <LinearGradient
          colors={["#8b173f", "#650725", "#b91762"]} locations={[0, 0.48, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={[styles.adultShortcut, { maxWidth: width >= 600 ? 80 : 48, borderRadius: width >= 600 ? 22 : 13 }]}>
          <Text allowFontScaling={false} style={[styles.adultShortcutNumber, { fontSize: width >= 600 ? 40 : 24, lineHeight: width >= 600 ? 44 : 27 }]}>+18</Text>
          <View style={[styles.adultShortcutAccent, { width: width >= 600 ? 54 : 30 }]} />
          <Text numberOfLines={1} style={[styles.adultShortcutLabel, { fontSize: width >= 600 ? 14 : width >= 375 ? 9 : 8, lineHeight: width >= 600 ? 18 : 12 }]}>{Platform.OS === "ios" ? "Sex Shop" : "Cuidados"}</Text>
        </LinearGradient> : <Image source={icons[category.icon]} style={[styles.quickIcon, { maxWidth: width >= 600 ? 80 : 48 }]} contentFit="contain" />}
        {category.icon !== "adult" && <Text numberOfLines={width < 375 ? 2 : 1} style={[styles.quickTitle, { minHeight: width < 375 ? 24 : undefined, fontSize: width >= 600 ? 14 : width >= 430 ? 10 : width >= 375 ? 9 : 8, lineHeight: width >= 600 ? 18 : 12 }]}>{category.label === "Ver categorias" ? "Categorias" : category.label}</Text>}
      </TouchableOpacity>)}
    </ScrollView>
  </View>;
}

const ProductSection=memo(function ProductSection({ section, onNavigate, favoriteIds, onFavoriteToggle }: {
  section: HomeProductSection;
  onNavigate: (href: string) => void;
  favoriteIds: Record<string, string>;
  onFavoriteToggle: (productId: string) => void;
}) {
  const showNewBadge = section.id === "novidades";
  const cardProducts=useMemo(()=>new Map(section.products.map(product=>[product.id,{...product,badge:showNewBadge&&product.badge==='Novo'?'Novo':null}])),[section.products,showNewBadge]);
  if (!section.products.length) return null;
  return (
    <View style={[styles.productSection, section.background === "subtle" && styles.productSectionSubtle]}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeaderCopy}>
          {section.label && section.id !== "achadinhos" && section.id !== "especial-de-natal" ? <Text style={styles.eyebrow}>{section.label.toUpperCase()}</Text> : null}
          <Text style={[styles.productSectionTitle, section.id === "especial-de-natal" && { fontSize: 26, lineHeight: 33, color: "#72001D" }]}>{section.title}</Text>
          {section.subtitle && section.id !== "especial-de-natal" ? <Text style={styles.productSectionSubtitle}>{section.subtitle}</Text> : null}
        </View>
        <TouchableOpacity onPress={() => onNavigate(section.route)}><Text style={styles.more}>Ver mais →</Text></TouchableOpacity>
      </View>
      <MasonryColumns
        data={section.products}
        keyExtractor={(product) => product.id}
        renderItem={(product, index) => <ProductCard product={cardProducts.get(product.id)!} badgeSeal={false} compact showFavorite
          imageAspectRatio={masonryImageAspectRatio(index)} preserveEntireImage performanceScope="home"
          isFavorite={Boolean(favoriteIds[product.id])} onFavoriteToggle={onFavoriteToggle} />}
      />
      <TouchableOpacity style={styles.allButton} onPress={() => onNavigate(section.route)}>
        <Text style={styles.allButtonText}>{section.moreLabel} →</Text>
      </TouchableOpacity>
    </View>
  );
});

function Benefits({ benefits }: { benefits: MobileHomePayload["benefits"] }) {
  const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
    gift: "gift-outline",
    card: "card-outline",
    shield: "shield-checkmark-outline",
  };
  return (
    <View style={styles.benefits}>
      {benefits.map((benefit) => (
        <View key={benefit.title} style={styles.benefitItem}>
          <Ionicons name={icons[benefit.icon] ?? "checkmark-circle-outline"} size={22} color={Colors.primary} />
          <View style={styles.benefitCopy}><Text style={styles.benefitTitle}>{benefit.title}</Text><Text style={styles.benefitSubtitle}>{benefit.subtitle}</Text></View>
        </View>
      ))}
    </View>
  );
}

function FinalCta({ cta, onNavigate }: { cta: MobileHomePayload["finalCta"]; onNavigate: (href: string) => void }) {
  return (
    <LinearGradient colors={["#1A0A0F", "#2D0A18", "#1A0A0F"]} style={styles.finalCta}>
      <Text style={styles.finalCtaLabel}>{cta.label.toUpperCase()}</Text>
      <Text style={styles.finalCtaTitle}>{cta.titlePrefix}</Text>
      <Text style={styles.finalCtaHighlight}>{cta.titleHighlight}</Text>
      <Text style={styles.finalCtaDescription}>{cta.description}</Text>
      <TouchableOpacity
        style={styles.finalCtaButton}
        onPress={() => onNavigate(cta.href)}
        accessibilityRole="button"
        accessibilityLabel="Ver coleção e novidades da KA Bijoux"
      >
        <Text style={styles.finalCtaButtonText}>{cta.button}</Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

function RealReviews({ reviews }: { reviews: MobileHomePayload["reviews"] }) {
  if (!reviews.length) return null;
  return (
    <View style={styles.reviews}>
      <Text style={styles.eyebrow}>AVALIAÇÕES REAIS</Text>
      <Text style={styles.sectionHeading}>O que nossas clientes dizem</Text>
      {reviews.map((review) => (
        <View key={review.id} style={styles.reviewCard}>
          <Text style={styles.reviewStars}>{"★".repeat(Math.max(1, Math.min(5, review.rating)))}</Text>
          <Text style={styles.reviewText}>“{review.comment}”</Text>
          <Text style={styles.reviewAuthor}>
            {review.customerName}{review.city ? ` • ${review.city}${review.state ? `/${review.state}` : ""}` : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

function CategoryGrid({ categories, onNavigate }: { categories: HomeCategory[]; onNavigate: (href: string) => void }) {
  if (!categories.length) return null;
  return (
    <View style={styles.categoriesSection}>
      <Text style={styles.eyebrow}>CATÁLOGO</Text>
      <Text style={styles.sectionHeading}>Todas as categorias</Text>
      <View style={styles.categoryGrid}>
        {categories.map((category) => (
          <TouchableOpacity key={category.id} style={styles.categoryCard} onPress={() => onNavigate(`/produtos?category=${category.slug}`)}>
            {category.imageUrl ? (
              <Image source={resolveUrl(category.imageUrl)} style={styles.categoryImage} contentFit="cover" cachePolicy="memory-disk" />
            ) : (
              <View style={[styles.categoryImage, styles.categoryPlaceholder]}>
                <Ionicons name="sparkles-outline" size={28} color={Colors.primary} />
              </View>
            )}
            <View style={styles.categoryCopy}>
              <Text style={styles.categoryTitle} numberOfLines={2}>{category.name}</Text>
              <Text style={styles.categoryCount}>{category.mobileProductCount} produtos</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function HomeSkeleton() {
  const { width } = useWindowDimensions();
  const gap = 8;
  const cardWidth = Math.max(0, (width - 16 - gap) / 2);
  return (
    <View style={styles.skeletonWrap}>
      <View style={[styles.skeleton, styles.skeletonHero]} />
      <View style={styles.skeletonRow}>
        {[0, 1, 2, 3].map((item) => <View key={item} style={[styles.skeleton, styles.skeletonCircle]} />)}
      </View>
      <View style={[styles.skeleton, styles.skeletonTitle]} />
      <View style={styles.skeletonProductGrid}>
        {[0, 1].map((item) => <View key={item} style={[styles.skeleton, styles.skeletonProduct, { width: cardWidth }]} />)}
      </View>
    </View>
  );
}

type HomeBlock =
  | { key: "loading-catalogue"; type: "loading" }
  | { key: "hero"; type: "hero"; banners: HomeBanner[] }
  | { key: "stories"; type: "stories"; stories: HomeStory[]; logoUrl?: string }
  | { key: "quick"; type: "quick"; categories: HomeQuickCategory[] }
  | { key: string; type: "products"; section: HomeProductSection }
  | { key: "benefits"; type: "benefits"; benefits: MobileHomePayload["benefits"] }
  | { key: "reviews"; type: "reviews"; reviews: MobileHomePayload["reviews"] }
  | { key: "final"; type: "final"; cta: MobileHomePayload["finalCta"] };

const HomeBlockView = memo(function HomeBlockView({ block, onNavigate, onOpenStory, favoriteIds, onFavoriteToggle }: {
  block: HomeBlock;
  onNavigate: (href: string) => void;
  onOpenStory: (story: HomeStory) => void;
  favoriteIds: Record<string, string>;
  onFavoriteToggle: (productId: string) => void;
}) {
  switch (block.type) {
    case "loading": return <View style={{padding:16}}><View style={[styles.skeleton,styles.skeletonTitle]}/><View style={styles.skeletonRow}><View style={[styles.skeleton,styles.skeletonProduct,{flex:1}]}/><View style={[styles.skeleton,styles.skeletonProduct,{flex:1}]}/></View></View>;
    case "hero": return <HeroCarousel banners={block.banners} onNavigate={onNavigate} />;
    case "stories": return <Stories stories={block.stories} logoUrl={block.logoUrl} onOpen={onOpenStory} />;
    case "quick": return <QuickCategories categories={block.categories} onNavigate={onNavigate} />;
    case "products": return <ProductSection section={block.section} onNavigate={onNavigate} favoriteIds={favoriteIds} onFavoriteToggle={onFavoriteToggle} />;
    case "benefits": return <Benefits benefits={block.benefits} />;
    case "reviews": return <RealReviews reviews={block.reviews} />;
    case "final": return <FinalCta cta={block.cta} onNavigate={onNavigate} />;
  }
});

export default function HomeScreen() {
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay: require('../../assets/fonts/PlayfairDisplay-Bold.ttf'),
    Inter: require('../../assets/fonts/Inter-Regular.ttf'),
  });
  const customer = useAuthStore((state) => state.customer?.id??null);
  const itemCount = useCartStore((state) => state.itemCount);
  const fetchCart = useCartStore((state) => state.fetchCart);
  const [home, setHome] = useState<MobileHomePayload | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Record<string, string>>({});
  const favoriteIdsRef=useRef(favoriteIds);
  useEffect(()=>{favoriteIdsRef.current=favoriteIds;},[favoriteIds]);
  const [selectedStory, setSelectedStory] = useState<HomeStory | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeController = useRef<AbortController | null>(null);
  const hasHomeContent = useRef(false);
  const favoriteLocks = useRef(new Set<string>());
  const allowedCategorySlugs = useMemo(
    () => new Set(home?.categories.map((category) => category.slug) ?? []),
    [home?.categories]
  );

  const navigate = useCallback((href: string) => {
    if (!isSafeStoreHref(href, allowedCategorySlugs)) return;
    if (/^https?:\/\//i.test(href)) {
      const parsed = new URL(href);
      if (parsed.hostname === "kabijoux.com.br" || parsed.hostname.endsWith(".kabijoux.com.br")) {
        router.push(toMobileRoute(`${parsed.pathname}${parsed.search}`) as never);
      } else {
        Linking.openURL(href);
      }
      return;
    }
    router.push(toMobileRoute(href) as never);
  }, [allowedCategorySlugs, router]);

  useFocusEffect(useCallback(() => {
    let active = true;
    setFavoriteIds({});
    if (!customer) return () => { active = false; };
    void favoritesApi.list().then((response) => {
      if (!active) return;
      const rows = response.data?.data ?? [];
      const next: Record<string, string> = {};
      for (const row of rows) {
        if (typeof row?.id === "string" && typeof row?.favoriteId === "string") next[row.id] = row.favoriteId;
      }
      setFavoriteIds(next);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [customer]));

  const toggleFavorite = useCallback(async (productId: string) => {
    if (!customer) {
      router.push("/(auth)/entrada");
      return;
    }
    if (favoriteLocks.current.has(productId)) return;
    favoriteLocks.current.add(productId);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    const existingId = favoriteIdsRef.current[productId];
    if (existingId) {
      setFavoriteIds((current) => { const next = { ...current }; delete next[productId]; return next; });
      try { await favoritesApi.remove(existingId); }
      catch { setFavoriteIds((current) => ({ ...current, [productId]: existingId })); Alert.alert("Favoritos", "Não foi possível atualizar seus favoritos."); }
    } else {
      setFavoriteIds((current) => ({ ...current, [productId]: `pending:${productId}` }));
      try {
        const response = await favoritesApi.create(productId);
        const createdId = response.data?.data?.id;
        if (typeof createdId !== "string") throw new Error("Resposta de favorito inválida");
        setFavoriteIds((current) => ({ ...current, [productId]: createdId }));
      } catch {
        setFavoriteIds((current) => { const next = { ...current }; delete next[productId]; return next; });
        Alert.alert("Favoritos", "Não foi possível salvar este favorito. Tente novamente.");
      }
    }
    favoriteLocks.current.delete(productId);
  }, [customer, router]);

  const loadHome = useCallback(async (refresh = false) => {
    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    let catalogueArrived=false;
    if(Platform.OS==='ios'&&!hasHomeContent.current)void homeApi.initial(controller.signal).then(response=>{
      if(!controller.signal.aborted&&!catalogueArrived&&!hasHomeContent.current&&validPublicHome(response.data?.data)){
        setHome(response.data.data);hasHomeContent.current=true;setLoading(false);traceFirst('home.initial_products_ready');
      }
    }).catch(()=>undefined);
    if(Platform.OS==='ios'&&!hasHomeContent.current)void homeApi.presentation(controller.signal).then(response=>{
      if(!controller.signal.aborted&&!catalogueArrived&&isHomePayload(response.data?.data)){
        setHome(response.data.data);traceFirst('home.presentation_ready');
      }
    }).catch(()=>undefined);

    const networkRequest = (async () => {
      try {
        return await homeApi.get(controller.signal);
      } catch (firstError) {
        if (controller.signal.aborted) throw firstError;
        await new Promise((resolve) => setTimeout(resolve, 500));
        return homeApi.get(controller.signal);
      }
    })();

    if (!refresh) {
      try {
        const cached = canPersistHomeCatalog(Platform.OS) ? await AsyncStorage.getItem(CACHE_KEY) : null;
        const parsed = cached ? JSON.parse(cached) : null;
        if (validPublicHome(parsed)) {
          setHome(parsed);
          hasHomeContent.current = true;
          setLoading(false);
        }
      } catch {
        await AsyncStorage.removeItem(CACHE_KEY).catch(() => undefined);
      }
    }

    try {
      const response = await networkRequest;
      const payload = response.data?.data;
      if (!isHomePayload(payload)) throw new Error("Resposta inválida da Home");
      catalogueArrived=true;
      traceFirst('home.catalogue_ready');
      setHome(payload);
      hasHomeContent.current = true;
      setOffline(false);
      if (canPersistHomeCatalog(Platform.OS) && validPublicHome(payload)) void AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      if(Platform.OS==='ios')setTimeout(()=>{
        if(controller.signal.aborted)return;
        void homeApi.social(controller.signal).then(extra=>{
          if(!controller.signal.aborted)setHome(current=>{
            if(!current)return current;
            const stories=extra.data.data.stories??[],reviews=extra.data.data.reviews??[];
            return JSON.stringify([current.stories,current.reviews])===JSON.stringify([stories,reviews])?current:{...current,stories,reviews};
          });
        }).catch(()=>undefined);
      },500);
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setOffline(true);
      setError(hasHomeContent.current ? "Sem conexão. Exibindo os dados salvos." : "Não foi possível carregar a loja.");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    traceFirst('home.mounted');
    void loadHome();
    return () => activeController.current?.abort();
  }, [loadHome]);

  const catalogueVisible=Boolean(home&&!home.presentationOnly);
  useEffect(()=>{if(catalogueVisible){traceFirst('home.catalogue_commit');return measureFrames();}},[catalogueVisible]);

  useEffect(() => {
    if (customer) void fetchCart();
  }, [customer, fetchCart]);

  const homeBlocks = useMemo<HomeBlock[]>(() => {
    if (!home) return [];
    const banners = home.banners;
    const featured: HomeBlock[] = [
      { key: "hero", type: "hero", banners },
      { key: "stories", type: "stories", stories: home.stories, logoUrl: home.theme?.storyLogoUrl },
      { key: "quick", type: "quick", categories: home.quickCategories },
    ];
    const blocks: HomeBlock[] = [...featured];
    if(home.presentationOnly)return [...blocks,{key:'loading-catalogue',type:'loading'}];
    // A ordem editorial vem do backend para permitir campanhas sazonais sem
    // nova versão do app (por exemplo, Especial de Natal antes de Achadinhos).
    const sections = orderedHomeProductSections(home.sections);
    sections.forEach((section) => {
      blocks.push({ key: `products-${section.id}`, type: "products", section });
    });
    blocks.push(
      { key: "reviews", type: "reviews", reviews: home.reviews },
      { key: "final", type: "final", cta: home.finalCta },
    );
    return blocks;
  }, [home]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar style="light" backgroundColor={home?.theme?.seasonalDecoration ? "#700019" : home?.theme?.headerColors?.[0] ?? "#7a002e"} />
      <Header itemCount={itemCount} favoriteCount={Object.keys(favoriteIds).length} theme={home?.theme} onNavigate={navigate} />
      {offline ? (
        <TouchableOpacity style={styles.offlineBanner} onPress={() => void loadHome(true)}>
          <Ionicons name="cloud-offline-outline" size={16} color="#7f1d1d" />
          <Text style={styles.offlineText}>{error} Toque para tentar novamente.</Text>
        </TouchableOpacity>
      ) : null}
      <FlatList
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 16 }]}
        data={home ? homeBlocks : []}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <HomeBlockView block={item} onNavigate={navigate} onOpenStory={setSelectedStory} favoriteIds={favoriteIds} onFavoriteToggle={toggleFavorite} />
        )}
        initialNumToRender={4}
        maxToRenderPerBatch={2}
        updateCellsBatchingPeriod={50}
        windowSize={3}
        removeClippedSubviews={Platform.OS === "android"}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadHome(true)} tintColor={Colors.primary} />}
        ListEmptyComponent={loading ? <HomeSkeleton /> : !home ? (
          <View style={styles.errorState}>
            <Ionicons name="cloud-offline-outline" size={48} color={Colors.primary} />
            <Text style={styles.errorTitle}>Não foi possível abrir a loja</Text>
            <Text style={styles.errorDescription}>Verifique sua internet e tente novamente.</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => void loadHome(true)}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      />
      {selectedStory ? <StoryViewer story={selectedStory} onClose={() => setSelectedStory(null)} onNavigate={navigate} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#700019" },
  scroll: { flex: 1 },
  scrollContent: { backgroundColor: "#fff7f9" },
  header: {
    paddingHorizontal: 12,
    paddingTop: 2,
    paddingBottom: 6,
    gap: 5,
    zIndex: 10,
  },
  headerTopRow: {
    minHeight: Platform.OS === "ios" ? 47 : 45,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  headerTopRowSeasonal: { minHeight: 72 },
  wordmark: { position: "absolute", left: 0, right: 0, top: -3, bottom: -3, flexDirection: "row", alignItems: "center", justifyContent: "center", zIndex: 0 },
  seasonalLogo: { width: 78, height: 78 },
  wordmarkKa: { color: "#fff", fontFamily: "PlayfairDisplay", fontSize: 29, fontWeight: "900", letterSpacing: -2 },
  wordmarkBijoux: { color: "#f5d277", fontFamily: "PlayfairDisplay", fontSize: 21, letterSpacing: -1 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 0 },
  headerSideAction: { zIndex: 2 },
  headerButton: { width: 30, height: 36, alignItems: "center", justifyContent: "center", zIndex: 2 },
  headerBadge: { position: "absolute", right: 0, top: 1, minWidth: 15, height: 15, borderRadius: 8, backgroundColor: "#ed145b", borderWidth: 1, borderColor: "#fff", alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  headerBadgeText: { color: "#fff", fontSize: 8, fontWeight: "800" },
  searchShell: { minHeight: 44, borderRadius: 22, backgroundColor: "#fff", paddingHorizontal: 13, justifyContent: "center", overflow: "hidden", ...Shadows.sm },
  searchShellPressed: { backgroundColor: "#fff0f4", opacity: 0.85 },
  searchContent: { flexDirection: "row", alignItems: "center", gap: 9 },
  searchPlaceholder: { flex: 1, minWidth: 0, color: "#806d75", fontFamily: "Inter", fontSize: 12, paddingVertical: 10 },
  offlineBanner: { minHeight: 38, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#fee2e2", flexDirection: "row", gap: 7, alignItems: "center" },
  offlineText: { flex: 1, color: "#7f1d1d", fontSize: 11, fontWeight: "600" },
  heroWrap: { width: "100%", paddingTop: 8, paddingBottom: 24, overflow: "visible" },
  heroCarousel: { alignSelf: "center", overflow: "hidden", borderRadius: 16, ...Shadows.sm },
  heroSlide: { aspectRatio: 2.8, backgroundColor: "#a00029", borderRadius: 16, borderWidth: 1, borderColor: "#fff", overflow: "hidden" },
  heroBackdropImage: { opacity: 0.52 },
  dots: { position: "absolute", left: 0, right: 0, bottom: 28, zIndex: 4, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.82)" },
  dotActive: { width: 16, backgroundColor: "#f12b70" },
  storiesSection: { marginHorizontal: 14, marginTop: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 1 },
  storyHeadingRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  storyHeadingGroup: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 3 },
  storyHeading: { fontFamily: 'PlayfairDisplay', fontSize: 20, lineHeight: 25, color: '#151015', fontWeight: "700" },
  storyHeadingKa: { fontFamily: 'PlayfairDisplay', fontSize: 23, lineHeight: 26, color: Colors.primary, fontWeight: "700", fontStyle: "italic", marginLeft: 1 },
  storeLove: { minHeight: 36, maxWidth: "64%", flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20, backgroundColor: "#fceaf1", borderWidth: 1, borderColor: "#ffd3e0", ...Shadows.sm },
  storeLoveHeartWrap: { width: 25, alignItems: "center", justifyContent: "center" },
  storeLoveCopy: { flexShrink: 1, minWidth: 0, justifyContent: "center" },
  storeLoveLabel: { color: Colors.primary, fontSize: 10, lineHeight: 13, fontWeight: "800" },
  storeLoveCountText: { color: "#75495b", fontSize: 8, lineHeight: 10, fontWeight: "600", fontVariant: ["tabular-nums"] },
  storeLovePromptBackdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "rgba(45, 9, 24, 0.62)" },
  storeLovePromptCard: { width: "100%", maxWidth: 360, alignItems: "center", borderRadius: 28, borderWidth: 1, borderColor: "#f8cfdd", paddingHorizontal: 24, paddingTop: 28, paddingBottom: 20, backgroundColor: "#fff9fb", ...Shadows.md },
  storeLovePromptIcon: { width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center", backgroundColor: "#fce5ee", borderWidth: 1, borderColor: "#f7bfd2" },
  storeLovePromptTitle: { marginTop: 16, color: "#721932", fontFamily: "PlayfairDisplay", fontSize: 22, lineHeight: 28, fontWeight: "800", textAlign: "center" },
  storeLovePromptText: { marginTop: 9, marginBottom: 20, color: "#6b535c", fontSize: 13, lineHeight: 20, textAlign: "center" },
  storeLovePromptPrimary: { width: "100%", borderRadius: 18, overflow: "hidden", ...Shadows.sm },
  storeLovePromptPrimaryFill: { minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  storeLovePromptPrimaryText: { color: "#fff", fontSize: 14, fontWeight: "800" },
  storeLovePromptSecondary: { width: "100%", minHeight: 46, marginTop: 10, alignItems: "center", justifyContent: "center", borderRadius: 18, borderWidth: 1, borderColor: "#e9a9be", backgroundColor: "#fff" },
  storeLovePromptSecondaryText: { color: Colors.primary, fontSize: 14, fontWeight: "800" },
  storeLovePromptLater: { minHeight: 42, marginTop: 4, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  storeLovePromptLaterText: { color: "#806a73", fontSize: 13, fontWeight: "700" },
  eyebrow: { color: Colors.primary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5, marginBottom: 4 },
  sectionHeading: { color: "#6e1430", fontSize: 23, lineHeight: 28, fontFamily: "PlayfairDisplay" },
  storyList: { paddingTop: 7, paddingBottom: 1, flexDirection: "row", justifyContent: "space-between", gap: 4 },
  storyItem: { flex: 1, minWidth: 0, alignItems: "center" },
  storyRing: { width: 64, height: 64, borderRadius: 32, padding: 3, ...Shadows.sm },
  storyInner: { flex: 1, borderRadius: 29, padding: 2, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  storyCover: { width: "100%", height: "100%", borderRadius: 27, backgroundColor: "#fff6fa" },
  storyEmptyIcon: { alignSelf: "center" },
  storyLabel: { marginTop: 4, color: "#25141b", fontSize: 10, fontWeight: "800", textAlign: "center" },
  emptyStoryBackdrop: { flex: 1, justifyContent: "center", alignItems: "center", padding: 22, backgroundColor: "rgba(0,0,0,0.68)" },
  emptyStoryCard: { width: "100%", maxWidth: 360, borderRadius: 26, borderWidth: 1, borderColor: "#fce7f3", paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24, alignItems: "center", backgroundColor: "#fff8fb", ...Shadows.md },
  emptyStoryClose: { position: "absolute", right: 12, top: 12, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  emptyStoryLogo: { width: 62, height: 62 },
  emptyStoryTitle: { color: "#7b1837", fontFamily: "PlayfairDisplay", fontWeight: "800", fontSize: 22, marginTop: 8 },
  emptyStoryText: { color: "#6b5b62", fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: 8 },
  storyModal: { flex: 1, backgroundColor: "rgba(9,2,5,0.98)" },
  storySafe: { flex: 1 },
  storyTop: { height: 52, paddingHorizontal: 14, flexDirection: "row", alignItems: "center" },
  storyModalTitle: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "800" },
  storyClose: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  storyProgress: { flexDirection: "row", gap: 4, paddingHorizontal: 12, paddingBottom: 8 },
  storyProgressBar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)" },
  storyProgressActive: { backgroundColor: Colors.primary },
  storyMedia: { flex: 1, marginHorizontal: 8, borderRadius: 18, overflow: "hidden", backgroundColor: "#14070c" },
  storyMediaBackground: { opacity: 0.36, transform: [{ scale: 1.08 }] },
  storyMediaShade: { backgroundColor: "rgba(20,7,12,0.34)" },
  storyUnavailable: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  storyUnavailableText: { color: "#fff", fontSize: 14 },
  storyText: { color: "#fff", textAlign: "center", fontSize: 15, paddingHorizontal: 18, paddingTop: 12 },
  storyReviewCard: { marginHorizontal: 14, marginTop: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.12)" },
  storyReviewStars: { color: "#f8cc64", fontSize: 13, letterSpacing: 2 },
  storyReviewQuote: { color: "#fff", fontSize: 13, lineHeight: 18, marginTop: 4 },
  storyReviewByline: { color: "#ffdbe8", fontSize: 10, marginTop: 5 },
  storyActions: { minHeight: 76, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  storyNavButton: { minWidth: 82, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 10 },
  storyNavText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  storyLinkButton: { backgroundColor: Colors.primary, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10 },
  storyLinkText: { color: "#fff", fontSize: 11, fontWeight: "900" },
  quickSection: { marginHorizontal: 8, marginTop: 12, marginBottom: 4, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: "#efd0dd", backgroundColor: "#fff", shadowColor: "#db2777", shadowOpacity: 0.15, shadowRadius: 15, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  quickRow: { width: "100%", flexGrow: 1, paddingHorizontal: 4, alignItems: "center", gap: 0 },
  quickCard: { flex: 1, minWidth: 0, paddingHorizontal: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 },
  quickIcon: { width: "100%", maxWidth: 48, aspectRatio: 1 },
  adultShortcut: { width: "100%", flex: 1, minHeight: 0, alignItems: "center", justifyContent: "center", gap: 2, borderWidth: 2, borderColor: "#ff237e", shadowColor: "#db2777", shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  adultShortcutNumber: { color: "#fff", fontWeight: "800", fontStyle: "italic", letterSpacing: -1 },
  adultShortcutAccent: { height: 6, borderTopWidth: 1.5, borderTopColor: "#edc46e", borderTopLeftRadius: 20, borderTopRightRadius: 20, transform: [{ rotate: "-4deg" }] },
  adultShortcutLabel: { color: "#fff", fontWeight: "600" },
  quickCardDivider: { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: "#e7bdcc" },
  quickTitle: { color: '#21181d', fontSize: 9, fontWeight: '500', textAlign: 'center', lineHeight: 12 },
  productSection: { paddingHorizontal: 8, paddingVertical: 10, backgroundColor: "#fff" },
  productSectionSubtle: { backgroundColor: Colors.pinkPale },
  sectionHeader: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 8 },
  sectionHeaderCopy: { flex: 1 },
  productSectionTitle: { color: "#171217", fontSize: 20, lineHeight: 25, fontFamily: "PlayfairDisplay" },
  productSectionSubtitle: { color: "#826672", fontSize: 10, lineHeight: 14, marginTop: 2 },
  skeletonProductGrid: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  more: { color: Colors.primary, fontSize: 11, fontWeight: "800" },
  allButton: { alignSelf: "center", marginTop: 11, minHeight: 38, borderRadius: 20, backgroundColor: Colors.primary, paddingHorizontal: 20, maxWidth: "100%", alignItems: "center", justifyContent: "center" },
  allButtonText: { color: "#fff", fontSize: 12, fontWeight: "900" },
  benefits: { marginHorizontal: 10, marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-around", minHeight: 58, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: "#fce7f3", backgroundColor: "#fff8fb", ...Shadows.sm },
  benefitItem: { flex: 1, minWidth: 0, minHeight: 34, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: "#edbad0" },
  benefitCopy: { flex: 1, minWidth: 0 },
  benefitTitle: { color: "#25131d", fontSize: 8, lineHeight: 10, fontWeight: "900" },
  benefitSubtitle: { color: "#77616b", fontSize: 7, lineHeight: 9, marginTop: 1 },
  finalCta: { paddingHorizontal: 24, paddingVertical: 72, alignItems: "center" },
  finalCtaLabel: { color: "#f472b6", fontSize: 14, fontWeight: "700", letterSpacing: 2 },
  finalCtaTitle: { marginTop: 16, color: "#fff", fontFamily: "PlayfairDisplay", fontSize: 34, lineHeight: 40, fontWeight: "800", textAlign: "center" },
  finalCtaHighlight: { color: "#fb7185", fontFamily: "PlayfairDisplay", fontSize: 34, lineHeight: 40, fontWeight: "800", textAlign: "center" },
  finalCtaDescription: { color: "#9ca3af", fontSize: 18, lineHeight: 26, textAlign: "center", marginTop: 20 },
  finalCtaButton: { marginTop: 32, minHeight: 52, borderRadius: 16, paddingHorizontal: 32, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  finalCtaButtonText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  reviews: { padding: 16, paddingTop: 32, backgroundColor: "#fff8fb" },
  reviewCard: { marginTop: 12, borderRadius: 20, padding: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: "#f8d2dc", ...Shadows.sm },
  reviewStars: { color: "#f6b51b", letterSpacing: 2, fontSize: 16 },
  reviewText: { color: "#5c4550", fontSize: 13, lineHeight: 20, marginTop: 8 },
  reviewAuthor: { color: "#7b1837", fontSize: 11, fontWeight: "800", marginTop: 10 },
  categoriesSection: { padding: 16, paddingTop: 30 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 15 },
  categoryCard: { width: "48%", flexGrow: 1, flexBasis: "45%", borderRadius: 20, overflow: "hidden", backgroundColor: "#fff", borderWidth: 1, borderColor: "#f6cfda", ...Shadows.sm },
  categoryImage: { width: "100%", height: 112, backgroundColor: "#ffeaf0" },
  categoryPlaceholder: { alignItems: "center", justifyContent: "center" },
  categoryCopy: { padding: 11 },
  categoryTitle: { color: "#4c1425", fontSize: 13, fontWeight: "900", minHeight: 32 },
  categoryCount: { color: "#9b7581", fontSize: 10, marginTop: 3 },
  loadingMore: { paddingVertical: 22 },
  footer: { marginTop: 28, backgroundColor: "#17070c", paddingHorizontal: 24, paddingVertical: 34, alignItems: "center" },
  footerLogo: { color: "#ff6b91", fontSize: 28, fontWeight: "900" },
  footerText: { color: "#cab9c0", fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 8 },
  footerCopy: { color: "#806d75", fontSize: 9, marginTop: 16 },
  skeletonWrap: { paddingBottom: 20 },
  skeleton: { backgroundColor: "#f5e6eb", overflow: "hidden" },
  skeletonHero: { width: "100%", aspectRatio: 2.15, marginTop: 10 },
  skeletonRow: { flexDirection: "row", gap: 14, padding: 16 },
  skeletonCircle: { width: 64, height: 64, borderRadius: 32 },
  skeletonTitle: { width: 210, height: 26, borderRadius: 8, margin: 16 },
  skeletonProduct: { height: 190, borderRadius: 14 },
  errorState: { minHeight: 440, alignItems: "center", justifyContent: "center", padding: 28 },
  errorTitle: { color: "#4c1425", fontSize: 20, fontWeight: "900", marginTop: 14, textAlign: "center" },
  errorDescription: { color: "#826672", fontSize: 13, marginTop: 6, textAlign: "center" },
  retryButton: { marginTop: 18, minHeight: 46, borderRadius: 23, paddingHorizontal: 24, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  retryText: { color: "#fff", fontSize: 13, fontWeight: "900" },
});
