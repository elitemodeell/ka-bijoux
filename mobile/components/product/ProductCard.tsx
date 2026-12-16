import { memo, useRef, useState } from "react";
import { useRecyclingState } from '@shopify/flash-list';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Dimensions, PixelRatio, Platform } from "react-native";
import { reviewedProductThumbnail } from "@/lib/product-media-policy";
import { traceCount } from "@/lib/performance-trace";
import { thumbnail } from "@/components/home/brand";
import { useRouter } from "expo-router";
import { Colors, BorderRadius, FontSizes, Shadows } from "@/constants/theme";
import { useCartStore } from "@/stores/cartStore";
import { useAuthStore } from "@/stores/authStore";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ResilientProductImage } from "@/components/product/ResilientProductImage";
import { PixMark } from "@/components/product/PixMark";
import { formatCatalogDisplayTitle } from "@shared/product-display-title";
import { catalogFeatureItems, catalogPriceParts } from "@shared/product-presentation";

type Variation = {
  id: string;
  name: string;
  value: string;
  imageUrl?: string | null;
  stock: number;
  isDefault: boolean;
  order: number;
};

interface ProductCardProps {
  product: {
    id: string;
    slug?: string | null;
    name: string;
    brand?: string | null;
    cardMetrics?: { rating: number; reviewCount: number; sold: number };
    price: number;
    promotionalPrice?: number | null;
    stock: number;
    purchaseReviewRequired?: boolean;
    updatedAt?: string | null;
    images: { url: string }[];
    isNew?: boolean;
    featured?: boolean;
    badge?: string | null;
    variations?: Variation[];
  };
  badgeSeal?: boolean;
  compact?: boolean;
  showFavorite?: boolean;
  isFavorite?: boolean;
  onFavoriteToggle?: (productId: string) => void;
  imageAspectRatio?: number;
  preserveEntireImage?: boolean;
  performanceScope?: string;
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatCurrency = (v: number) => currencyFormatter.format(v);
const PRODUCT_THUMBNAIL_WIDTH = Math.min(
  640,
  Math.ceil((Dimensions.get("window").width / 2) * PixelRatio.get()),
);
const productImageAspectRatios = new Map<string, number>();

const SITE = process.env.EXPO_PUBLIC_API_URL ?? "https://kabijoux.com.br";
function resolveUrl(url?: string | null, version?: string | null): string | null {
  if (!url) return null;
  const resolved = url.startsWith("http") ? url : `${SITE}${url}`;
  if (!version) return resolved;
  return `${resolved}${resolved.includes("?") ? "&" : "?"}v=${encodeURIComponent(version)}`;
}

function ProductCardComponent({
  product,
  badgeSeal = false,
  compact = false,
  showFavorite = false,
  isFavorite = false,
  onFavoriteToggle,
  imageAspectRatio: imageAspectRatioOverride,
  performanceScope,
}: ProductCardProps) {
  if(performanceScope)traceCount(`${performanceScope}.product_card_renders`);
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const actionLock = useRef(false);
  const currentProductId = useRef(product.id); currentProductId.current=product.id;
  const [cartAction, setCartAction] = useRecyclingState<"add" | null>(null,[product.id],()=>{actionLock.current=false;});
  const customer = useAuthStore((state) => state.customer);

  const variations = product.variations ?? [];
  const hasVariations = variations.length > 0;

  const defaultVariation = variations.find((v) => v.isDefault) ?? variations[0] ?? null;
  const [activeVariation] = useRecyclingState<Variation | null>(defaultVariation,[product.id,defaultVariation?.id]);
  const mainImageUrl =
    resolveUrl(activeVariation?.imageUrl, product.updatedAt) ??
    resolveUrl(product.images[0]?.url, product.updatedAt) ??
    null;
  const [measuredImage, setMeasuredImage] = useState<{ url: string; ratio: number } | null>(null);
  const imageAspectRatio = mainImageUrl
    ? measuredImage?.url === mainImageUrl ? measuredImage.ratio : productImageAspectRatios.get(mainImageUrl) ?? 1
    : 1;
  // Restore dacb3fc's tall/medium/compact frames after the photo loads too.
  // Keep the current commercial information and contain the complete photo.
  const presentationAspectRatio = imageAspectRatioOverride ?? imageAspectRatio;
  function updateImageDimensions(width: number, height: number) {
    if (!mainImageUrl || width <= 0 || height <= 0) return;
    const ratio = width / height;
    if (!productImageAspectRatios.has(mainImageUrl) && productImageAspectRatios.size >= 500) {
      const oldestUrl = productImageAspectRatios.keys().next().value;
      if (oldestUrl) productImageAspectRatios.delete(oldestUrl);
    }
    productImageAspectRatios.set(mainImageUrl, ratio);
    setMeasuredImage((current) => current?.url === mainImageUrl && Math.abs(current.ratio - ratio) < 0.01
      ? current
      : { url: mainImageUrl, ratio });
  }

  const isAvailable = !product.purchaseReviewRequired && (hasVariations
    ? variations.some((v) => v.stock > 0)
    : product.stock > 0);

  const hasPromo = !!product.promotionalPrice && product.promotionalPrice < product.price;
  const displayPrice = hasPromo ? product.promotionalPrice! : product.price;
  const priceParts = catalogPriceParts(displayPrice);
  const facts = catalogFeatureItems(product.name, product.brand);
  const discount = hasPromo
    ? Math.round(((product.price - product.promotionalPrice!) / product.price) * 100)
    : 0;

  // Use real UUID for DB products. After dedupeProductCards fix, DB products
  // preserve their UUID; only Bling-only products still have "bling-" prefix.
  const productKey = !product.id.startsWith("bling-") ? product.id : (product.slug ?? product.id);

  function openProduct() {
    router.push({
      pathname: "/produto/[id]",
      params: {
        id: productKey,
        previewName: product.name,
        previewPrice: String(product.price),
        previewPromotionalPrice: product.promotionalPrice == null ? "" : String(product.promotionalPrice),
        previewStock: String(product.stock),
        previewImage: mainImageUrl ?? "",
      },
    });
  }

  async function handleCartAction() {
    if (!isAvailable) return;
    if (actionLock.current) return;
    if (!customer) {
      router.push("/(auth)/entrada");
      return;
    }
    if (hasVariations) {
      openProduct();
      return;
    }
    actionLock.current = true;
    setCartAction("add");
    try {
      await addItem(product.id, 1);
    } catch {
      Alert.alert("Não foi possível concluir agora", "Tente novamente.");
    } finally {
      if(currentProductId.current===product.id){actionLock.current = false;setCartAction(null);}
    }
  }

  return (
    <TouchableOpacity
      testID={`product-card-${product.id}`}
      style={[styles.card, compact && styles.compactCard]}
      onPress={openProduct}
      activeOpacity={0.9}
    >
      {/* Imagem */}
      <View testID="product-card-image" style={[styles.imageContainer, { aspectRatio: presentationAspectRatio }]}>
        <ResilientProductImage
          sources={Platform.OS==='ios' ? [reviewedProductThumbnail(product.id,mainImageUrl,PRODUCT_THUMBNAIL_WIDTH)] : [mainImageUrl ? thumbnail(mainImageUrl, PRODUCT_THUMBNAIL_WIDTH) : null, mainImageUrl]}
          performanceScope={performanceScope}
          style={styles.image}
          contentFit="contain"
          accessibilityLabel={`Imagem de ${product.name}`}
          onImageDimensions={updateImageDimensions}
        />

        {/* Badges */}
        <View style={styles.badges}>
          {product.badge ? (
            <View style={[styles.badge, styles.badgeNew, badgeSeal && styles.badgeSeal]}>
              <Text style={[styles.badgeText, badgeSeal && styles.badgeSealText]}>{product.badge}</Text>
            </View>
          ) : null}
          {hasPromo && (
            <View style={[styles.badge, styles.badgeDiscount]}>
              <Text style={styles.badgeText}>-{discount}%</Text>
            </View>
          )}
        </View>

        {!isAvailable && (
          <View style={styles.unavailableOverlay}>
            <Text style={styles.unavailableText}>{product.purchaseReviewRequired ? "Em revisão" : "Esgotado"}</Text>
          </View>
        )}
        {showFavorite ? (
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={(event) => { event.stopPropagation(); onFavoriteToggle?.(product.id); }}
            accessibilityRole="button"
            accessibilityState={{ selected: isFavorite }}
            accessibilityLabel={isFavorite ? `Remover ${product.name} dos favoritos` : `Adicionar ${product.name} aos favoritos`}
            hitSlop={6}
          >
            <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={19} color={Colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Informações compactas: fotografia inteira e preço/Pix/carrinho alinhados. */}
      <View style={[styles.info, compact && styles.compactInfo]}>
        <Text style={[styles.name, compact && styles.compactName, styles.homeText]} numberOfLines={2}>{formatCatalogDisplayTitle(product.name, product.id)}</Text>
        {facts.length ? <View style={styles.factsRow}>{facts.map(fact => <Text key={fact} style={styles.featureChip} numberOfLines={1}>{fact}</Text>)}</View> : null}
        {product.cardMetrics && product.cardMetrics.reviewCount > 0 ? <View style={styles.socialProof}><Ionicons name="star" size={12} color="#b77900" /><Text style={styles.featureText}>{product.cardMetrics.rating.toFixed(1)} ({product.cardMetrics.reviewCount})</Text></View> : product.cardMetrics && product.cardMetrics.sold > 0 ? <Text style={styles.featureText}>{product.cardMetrics.sold} {product.cardMetrics.sold === 1 ? "vendido" : "vendidos"}</Text> : null}
        {variations.length > 1 ? <Text style={styles.optionText} numberOfLines={1}>{variations.length} opções · escolha ao comprar</Text> : null}
        {hasPromo ? <Text style={styles.originalPrice}>{formatCurrency(product.price)}</Text> : null}
        <View style={styles.priceRow} testID="product-card-payment-row">
          <Text style={[styles.price, compact && styles.compactPrice]} accessibilityLabel={priceParts.full} adjustsFontSizeToFit numberOfLines={1}>
            <Text style={styles.currency}>R$ </Text>{priceParts.integer}<Text style={styles.cents}>,{priceParts.fraction}</Text>
          </Text>
          <PixMark size={19} />
          <TouchableOpacity
          style={[styles.floatingCart, !isAvailable && styles.addButtonDisabled]}
          onPress={(event) => { event.stopPropagation(); void handleCartAction(); }}
          disabled={!isAvailable || cartAction !== null}
          accessibilityRole="button"
          accessibilityState={{ disabled: !isAvailable || cartAction !== null, busy: cartAction !== null }}
          accessibilityLabel={`Adicionar ${product.name} ao carrinho`}
        >
          {cartAction === "add" ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="cart-outline" size={20} color="#fff" />}
        </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export const ProductCard = memo(ProductCardComponent);

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#eee7eb",
    overflow: "hidden",
    ...Shadows.sm,
    flex: 1,
  },
  compactCard: {
    borderRadius: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  imageContainer: { position: "relative", width: "100%", backgroundColor: "#fff" },
  image: {
    width: "100%",
    height: "100%",
  },
  badges: {
    position: "absolute",
    top: 8, left: 8,
    gap: 4, flexDirection: "column", maxWidth: '65%',
  },
  badge: {
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  badgeNew: { backgroundColor: Colors.primary },
  badgeDiscount: { backgroundColor: Colors.primaryDark },
  badgeText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  badgeSeal: { minHeight: 34, maxWidth: 64, borderRadius: 17, justifyContent: "center" },
  badgeSealText: { textAlign: "center", fontSize: 8, fontWeight: "900", textTransform: "uppercase" },
  floatingCart: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FF4D6D", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },
  factsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  featureChip: { fontSize: 10, lineHeight: 15, color: '#27272a', backgroundColor: '#f0f0f2', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, maxWidth: '100%' },
  favoriteButton: { position: "absolute", right: 7, top: 7, width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.85)", backgroundColor: "rgba(255,255,255,0.96)", alignItems: "center", justifyContent: "center", ...Shadows.sm },
  unavailableOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  unavailableText: { color: "#fff", fontWeight: "700", fontSize: FontSizes.sm },
  swatchesOverlay: {
    position: "absolute",
    bottom: 6, left: 6,
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
  },
  swatch: {
    width: 20, height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.6)",
    overflow: "hidden",
    backgroundColor: Colors.pinkPale,
  },
  swatchActive: {
    borderColor: "#fff",
    borderWidth: 2,
    transform: [{ scale: 1.15 }],
  },
  swatchUnavailable: { opacity: 0.4 },
  swatchImage: { width: "100%", height: "100%" },
  swatchDot: {
    flex: 1,
    backgroundColor: Colors.textMuted,
    margin: 2,
    borderRadius: 10,
  },
  swatchDotUnavailable: { backgroundColor: Colors.textLight },
  swatchExtra: {
    width: 20, height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  swatchExtraText: { color: "#fff", fontSize: 8, fontWeight: "700" },
  info: {
    padding: 10,
    gap: 6,
  },
  compactInfo: { padding: 9, gap: 5 },
  name: {
    fontSize: 13,
    color: "#171717",
    fontWeight: "700",
    lineHeight: 18,
  },
  compactName: { fontSize: 13, lineHeight: 17, fontWeight: "700" },
  homeText: { fontFamily: "Inter" },
  featureText: { fontSize: 11, lineHeight: 16, color: "#52525b" },
  socialProof: { flexDirection: "row", alignItems: "center", gap: 4 },
  optionText: { fontSize: 10, lineHeight: 14, color: "#71717a" },
  currency: { fontSize: 12, fontWeight: "600" },
  cents: { fontSize: 14, fontWeight: "700" },
  colorHint: {
    fontSize: 10,
    color: Colors.primary,
    fontWeight: "600",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
    marginTop: 2,
  },
  priceCopy: { flex: 1, minWidth: 0 },
  originalPrice: {
    fontSize: 10,
    color: Colors.textMuted,
    textDecorationLine: "line-through",
  },
  price: {
    fontSize: 24,
    flexShrink: 1,
    fontWeight: "800",
    color: "#171717",
  },
  compactPrice: { fontSize: 20, fontWeight: "800", flexShrink: 1 },
  homePrice: { color: Colors.primary, fontFamily: "Inter", fontWeight: "700" },
  pricePromo: { color: Colors.primary },
  addButtonDisabled: { backgroundColor: Colors.textLight },
});
