import { goBackOr } from "@/lib/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors, FontSizes, Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { ProductCard } from "@/components/product/ProductCard";
import { masonryImageAspectRatio } from "@/components/product/MasonryColumns";
import { FlashList } from "@shopify/flash-list";
import { useProductFavorites } from "@/hooks/useProductFavorites";
import { productsApi } from "@/services/api";

type Product = {
  id: string; slug?: string | null; name: string; price: number; promotionalPrice?: number | null;
  stock: number; images: Array<{ url: string }>; isNew?: boolean; featured?: boolean;
};

const SORT_OPTIONS = [
  { label: "Novidades",    value: "createdAt" },
  { label: "Menor preço", value: "price_asc" },
  { label: "Maior preço", value: "price_desc" },
  { label: "Mais vendidos", value: "best_sellers" },
];

const PAGE_SIZE = 20;

export default function ProdutosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { favoriteIds, toggleFavorite } = useProductFavorites();
  const { category, subcategory, title, promo, new: newParam, q, sort: routeSort, ordem, minPrice, maxPrice } = useLocalSearchParams<{
    category?: string;
    subcategory?: string;
    title?: string;
    promo?: string;
    new?: string;
    q?: string;
    sort?: string;
    ordem?: string;
    minPrice?: string;
    maxPrice?: string;
  }>();
  const isPromo = promo === "true";
  const isNew = newParam === "true";
  const query = typeof q === "string" ? q.trim() : "";

  const [products, setProducts]     = useState<Product[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestedSort = routeSort ?? ordem;
  const initialSort = SORT_OPTIONS.find((option) => option.value === requestedSort)?.value
    ?? ({ "mais-vendidos": "best_sellers", "menor-preco": "price_asc", "maior-preco": "price_desc" } as Record<string, string>)[requestedSort ?? ""]
    ?? "createdAt";
  const [sort, setSort]             = useState(initialSort);
  const [page, setPage]             = useState(1);
  const [hasMore, setHasMore]       = useState(true);
  const [error, setError]           = useState("");
  const requestId = useRef(0);

  useEffect(() => { setSort(initialSort); }, [initialSort]);

  async function fetchProducts(p: number, currentSort: string, replace: boolean) {
    const currentRequest = ++requestId.current;
    if (replace) setError("");
    try {
      const params: Record<string, string | number | boolean> = {
        page: p, pageSize: PAGE_SIZE, sort: currentSort,
      };
      if (category) params.category = category;
      if (subcategory) params.subcategory = subcategory;
      if (isPromo) params.promo = true;
      if (isNew) params.new = true;
      if (query) params.q = query;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;

      const res = await productsApi.list(params);
      if (currentRequest !== requestId.current) return;
      const data = res.data.data;
      const items: Product[] = data?.products ?? [];
      const total: number   = data?.total ?? 0;

      setProducts((prev) => replace ? items : [...new Map([...prev, ...items].map((item) => [item.id, item])).values()]);
      setHasMore(p * PAGE_SIZE < total);
      setPage(p);
    } catch {
      if (replace && currentRequest === requestId.current) {
        setProducts([]);
        setError("Não foi possível carregar os produtos. Tente novamente.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    }
  }

  useEffect(() => {
    setLoading(true);
    setProducts([]);
    setPage(1);
    setHasMore(true);
    fetchProducts(1, sort, true);
    return () => { requestId.current += 1; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, subcategory, sort, isPromo, isNew, query, minPrice, maxPrice]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchProducts(1, sort, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, category, subcategory, isPromo, isNew, query, minPrice, maxPrice]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    fetchProducts(page + 1, sort, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingMore, hasMore, page, sort, category, subcategory, isPromo, isNew, query, minPrice, maxPrice]);

  const screenTitle = title
    ?? (query
      ? `Busca: ${query}`
      : isPromo
        ? "Promoções"
        : isNew
          ? "Novidades"
          : subcategory
            ? subcategory.replace(/-/g, " ")
            : category
              ? category.replace(/-/g, " ")
              : "Produtos");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => goBackOr(router, "/(tabs)")} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{screenTitle}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Ordenação */}
      <FlatList
        style={styles.sortList}
        data={SORT_OPTIONS}
        keyExtractor={(item) => item.value}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortContainer}
        ListFooterComponent={<View style={styles.sortEndSpace} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.sortChip, sort === item.value && styles.sortChipActive]}
            onPress={() => setSort(item.value)}
          >
            <Text style={[styles.sortChipText, sort === item.value && styles.sortChipTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🛍️</Text>
          <Text style={styles.emptyTitle}>{error || "Nenhum produto encontrado"}</Text>
          <Text style={styles.emptyText}>{error ? "Verifique sua conexão e tente novamente." : "Tente outra categoria ou filtro"}</Text>
          {error ? <TouchableOpacity style={styles.retryButton} onPress={() => fetchProducts(1, sort, true)}><Text style={styles.retryText}>Tentar novamente</Text></TouchableOpacity> : null}
        </View>
      ) : (
        <FlashList
          data={products}
          keyExtractor={(item) => item.id}
          masonry
          numColumns={2}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}
          optimizeItemArrangement
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore
              ? <ActivityIndicator color={Colors.primary} style={{ marginVertical: 16 }} />
              : null
          }
          renderItem={({ item, index }) => (
            <View style={styles.masonryItem}>
              <ProductCard product={item} compact showFavorite imageAspectRatio={masonryImageAspectRatio(index)} preserveEntireImage
                isFavorite={Boolean(favoriteIds[item.id])} onFavoriteToggle={toggleFavorite} />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: Spacing.base, paddingVertical: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.surface, alignItems: "center", justifyContent: "center",
    ...Shadows.sm,
  },
  title: {
    flex: 1, fontSize: FontSizes.lg, fontWeight: "800",
    color: Colors.textPrimary, textAlign: "center", textTransform: "capitalize",
  },
  sortList: { flexGrow: 0, flexShrink: 0 },
  sortContainer: { paddingLeft: Spacing.base, paddingRight: 8, paddingBottom: 12, gap: 8 },
  sortEndSpace: { width: Spacing.base },
  sortChip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  sortChipActive:     { borderColor: Colors.primary, backgroundColor: Colors.pinkSoft },
  sortChipText:       { fontSize: FontSizes.sm, color: Colors.textSecondary, fontWeight: "500" },
  sortChipTextActive: { color: Colors.primary, fontWeight: "700" },
  list: { paddingHorizontal: 4, paddingTop: Spacing.base, paddingBottom: Spacing.base },
  masonryItem: { width: "100%", paddingHorizontal: 4, paddingBottom: 8 },
  emptyIcon:  { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontSize: FontSizes.md, fontWeight: "700", color: Colors.textPrimary, textAlign: "center" },
  emptyText:  { fontSize: FontSizes.sm, color: Colors.textMuted, textAlign: "center", marginTop: 6 },
  retryButton: { marginTop: 16, minHeight: 42, paddingHorizontal: 20, borderRadius: 21, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  retryText: { color: "#fff", fontSize: FontSizes.sm, fontWeight: "800" },
});
