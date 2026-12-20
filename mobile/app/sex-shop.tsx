import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { ActivityIndicator, AppState, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { CatalogSkeleton } from '@/components/product/CatalogSkeleton';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { requestReviewedAppStoreCatalog } from '@/services/api';
import { fetchAdultPage } from '@/services/adult-catalog';
import { ProductCard } from '@/components/product/ProductCard';
import { ResilientProductImage } from '@/components/product/ResilientProductImage';
import { useProductFavorites } from '@/hooks/useProductFavorites';
import { useAuthStore } from '@/stores/authStore';
import { clearPrivateCatalog, privateCatalogKey, readPrivateCatalog, privateCacheDiagnostics } from '@/lib/private-catalog-cache';
import { trace, registerPerformanceGauge } from '@/lib/performance-trace';

type Product = ComponentProps<typeof ProductCard>['product'];
type Category = { id: string; slug: string; name: string; count: number; image: string | null };
type Catalogue = { owner: string; products: Product[]; categories: Category[]; total: number; totalPages: number; page: number };
const sorts = [{ value: 'createdAt', label: 'Mais recentes' }, { value: 'price_asc', label: 'Menor preço' }, { value: 'price_desc', label: 'Maior preço' }, { value: 'best_sellers', label: 'Mais vendidos' }];

export default function AdultStorefront() {
  return <ApprovedAdultStorefront />;
}

function ApprovedAdultStorefront() {
  const router = useRouter();
  const owner = useAuthStore(s => s.customer?.id);
  const token = useAuthStore(s => s.token);
  const { width, fontScale } = useWindowDimensions();
  const [catalog, setCatalog] = useState<Catalogue | null>(null);
  const [search, setSearch] = useState(''), [query, setQuery] = useState('');
  const [category, setCategory] = useState(''), [sort, setSort] = useState('createdAt');
  const [sortOpen, setSortOpen] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const sequence = useRef(0), active = useRef<AbortController | null>(null), loading = useRef(false);
  const categoryUniverse = useRef<Category[]>([]);
  useEffect(()=>registerPerformanceGauge('adult.private_cache',privateCacheDiagnostics),[]);
  const prefetch = useRef<AbortController|null>(null);
  const current = catalog?.owner === owner ? catalog : null;
  useEffect(() => { const timer = setTimeout(() => setQuery(search.trim()), 280); return () => clearTimeout(timer); }, [search]);
  const filter = new URLSearchParams({ q: query, subcategory: category, sort, pageSize: '12' }).toString();
  const previousFilter = useRef(filter);

  const load = useCallback(async (page = 1, refresh = false) => {
    if (!owner || !token) { setCatalog(null); clearPrivateCatalog(); router.replace('/acesso-18'); return; }
    if (page > 1 && loading.current) return;
    active.current?.abort(); const controller = new AbortController(); active.current = controller;
    const serial = ++sequence.current, started = performance.now();
    const changed = previousFilter.current !== filter; previousFilter.current = filter;
    const key = privateCatalogKey(owner, token, `${filter}&page=${page}`);
    const cached = readPrivateCatalog(key);
    if (changed) setCatalog(null);
    if (cached && page === 1 && !changed) setCatalog(old => old?.owner === owner ? old : { ...cached.body, owner });
    loading.current = true; setBusy(true); setFailed(false); setRefreshing(refresh);
    requestReviewedAppStoreCatalog(true);
    const isCurrent = () => !controller.signal.aborted && serial === sequence.current && useAuthStore.getState().customer?.id === owner && useAuthStore.getState().token === token;
    try {
      const response = await fetchAdultPage(owner,token,filter,page,controller.signal,!refresh);
      if (!isCurrent()) return;
      const body = response.body;
      if (!body || !Array.isArray(body.products)) throw Error('Invalid catalogue');
      setCatalog(old => {
        if (body === cached?.body && old?.owner === owner && page === 1 && !changed) return old;
        const products = page === 1 ? body.products : [...(old?.owner === owner ? old.products : []), ...body.products];
        if (!query && !category) categoryUniverse.current = body.categories ?? [];
        return { owner, products: [...new Map(products.map((p: Product) => [p.id, p])).values()] as Product[], total: body.total, totalPages: body.totalPages, page, categories: categoryUniverse.current.length ? categoryUniverse.current : body.categories ?? [] };
      });
      trace('adult.catalogue_authorized', performance.now() - started, 200);
      if(page < body.totalPages && isCurrent()){
        prefetch.current?.abort(); const next=new AbortController();prefetch.current=next;
        void fetchAdultPage(owner,token,filter,page+1,next.signal,true).catch(error=>{
          if(next.signal.aborted || !isCurrent())return;
          const status=(error as {response?:{status?:number}}).response?.status;
          if(status===401||status===403){clearPrivateCatalog();setCatalog(null);router.replace('/acesso-18');}
        });
      }
    } catch (error) {
      if (!isCurrent()) return;
      clearPrivateCatalog(); setCatalog(null);
      const status = (error as { response?: { status?: number } }).response?.status;
      if (status === 401 || status === 403) router.replace('/acesso-18'); else setFailed(true);
    } finally {
      if (isCurrent()) { loading.current = false; setBusy(false); setRefreshing(false); }
    }
  }, [owner, token, filter, router, query, category]);

  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => { if(AppState.currentState==='active'&&!loading.current) void load(1,true); }, 25_000);
    const state = AppState.addEventListener('change', value => {
      if (value === 'active') void load(1,true);
      else { ++sequence.current; active.current?.abort(); prefetch.current?.abort(); clearPrivateCatalog(); setCatalog(null); loading.current = false; }
    });
    return () => { clearInterval(timer); state.remove(); ++sequence.current; active.current?.abort(); prefetch.current?.abort(); loading.current = false; trace('adult.pending_after_blur',privateCacheDiagnostics().consumers); };
  }, [load]));
  useEffect(() => { categoryUniverse.current = []; if (!owner || !token) { clearPrivateCatalog(); setCatalog(null); } }, [owner, token]);
  const { favoriteIds, toggleFavorite } = useProductFavorites();
  const columns = width < 350 && fontScale > 1.2 ? 1 : 2;
  const selectedSort = sorts.find(s => s.value === sort)!;
  const renderProduct=useCallback(({item}:{item:Product})=><View style={[styles.cell,columns===1&&{marginHorizontal:18}]}><ProductCard product={item} compact preserveEntireImage showFavorite isFavorite={Boolean(favoriteIds[item.id])} onFavoriteToggle={toggleFavorite} performanceScope="adult" /></View>,[columns,favoriteIds,toggleFavorite]);
  const visibleProducts=useMemo(()=>current?.products??[],[current?.products]);
  const keyExtractor=useCallback((p:Product)=>p.id,[]);

  const header = <View style={styles.header}>
    <View style={styles.topline}><View style={{flex:1,minWidth:0}}><Text style={styles.eyebrow}>KA BIJOUX · +18</Text><Text style={styles.title}>Sua intimidade.</Text></View><View style={styles.actions}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Meus favoritos" style={styles.iconButton} onPress={() => router.push('/favoritos')}><Ionicons name="heart-outline" size={23} color="#650c32" /></TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Meu carrinho" style={styles.iconButton} onPress={() => router.push('/(tabs)/carrinho')}><Ionicons name="bag-outline" size={23} color="#650c32" /></TouchableOpacity>
    </View></View>
    <LinearGradient colors={['#39091e', '#79143e', '#a83260']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
      <View style={styles.goldLine} /><Text style={styles.bannerTitle}>Intimidade, com cuidado.</Text><Text style={styles.bannerCopy}>Explore a seleção KA Bijoux.</Text><Text style={styles.bannerMark}>+18</Text>
    </LinearGradient>
    <View style={styles.search}><Ionicons name="search-outline" size={20} color="#83596b" /><TextInput style={styles.searchInput} value={search} onChangeText={setSearch} placeholder="Buscar nesta seleção" placeholderTextColor="#987381" accessibilityLabel="Buscar no Sex Shop" returnKeyType="search" clearButtonMode="while-editing" /></View>
    {current && current.categories.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: !category }} onPress={() => setCategory('')} style={styles.category}><View style={[styles.categoryImage, !category && styles.categorySelected]}><Ionicons name="grid-outline" size={25} color="#8b214b" /></View><Text style={styles.categoryText}>Todos</Text></TouchableOpacity>
      {current.categories.map(c => <TouchableOpacity key={c.id} accessibilityRole="button" accessibilityState={{ selected: category === c.slug }} onPress={() => setCategory(c.slug)} style={styles.category}>
        <ResilientProductImage sources={[c.image]} style={[styles.categoryImage, category === c.slug && styles.categorySelected]} contentFit="contain" compact accessibilityLabel={c.name} />
        <Text numberOfLines={2} style={styles.categoryText}>{c.name}</Text>
      </TouchableOpacity>)}
    </ScrollView>}
    <View style={styles.toolbar}><Text accessibilityLiveRegion="polite" style={styles.count}>{current ? `${current.total} ${current.total === 1 ? 'produto' : 'produtos'}` : 'Sua seleção'}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Filtros e ordenação" onPress={() => setSortOpen(true)} style={styles.sortButton}><Ionicons name="options-outline" size={18} color="#6f1940" /><Text style={styles.sortText}>{selectedSort.label}</Text><Ionicons name="chevron-down" size={13} color="#6f1940" /></TouchableOpacity></View>
  </View>;
  return <SafeAreaView style={styles.safe} edges={['bottom']}>
    <Stack.Screen options={{ title: 'Sex Shop +18', headerBackButtonDisplayMode: 'minimal', headerTintColor: '#650c32' }} />
    <FlashList key={columns} data={visibleProducts} numColumns={columns} keyExtractor={keyExtractor} ListHeaderComponent={header} contentContainerStyle={styles.content}
      renderItem={renderProduct} drawDistance={240} onLoad={({elapsedTimeInMs})=>trace('adult.list_first_draw',elapsedTimeInMs)} onEndReachedThreshold={0.4}
      onEndReached={() => { if (current && current.page < current.totalPages && !loading.current) void load(current.page + 1); }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(1, true)} tintColor="#7b1641" />}
      ListEmptyComponent={busy ? <CatalogSkeleton /> : <View style={styles.empty}>{busy ? <><ActivityIndicator color="#8a1d4b" /><Text style={styles.emptyText}>Preparando sua seleção…</Text></> : failed ? <><Text style={styles.emptyText}>Não foi possível carregar agora.</Text><TouchableOpacity accessibilityRole="button" style={styles.retry} onPress={() => void load()}><Text style={styles.retryText}>Tentar novamente</Text></TouchableOpacity></> : <><Ionicons name="search-outline" size={30} color="#9f7387" /><Text style={styles.emptyText}>{query || category ? 'Nenhum produto encontrado. Experimente outra busca.' : 'Novos produtos serão exibidos aqui quando estiverem disponíveis.'}</Text></>}</View>}
      ListFooterComponent={current?.products.length ? <View style={styles.footer}>{busy ? <ActivityIndicator color="#8a1d4b" /> : <Text style={styles.footerText}>KA BIJOUX · Uma seleção para você</Text>}</View> : null} />
    <Modal visible={sortOpen} transparent animationType="slide" onRequestClose={() => setSortOpen(false)}><View style={styles.modal}><TouchableOpacity style={styles.scrim} accessibilityLabel="Fechar ordenação" onPress={() => setSortOpen(false)} /><View style={styles.sheet}><Text style={styles.sheetTitle}>Ordenar produtos</Text>{sorts.map(s => <TouchableOpacity key={s.value} accessibilityRole="radio" accessibilityState={{ checked: s.value === sort }} style={styles.sortOption} onPress={() => { setSort(s.value); setSortOpen(false); }}><Text style={styles.sortText}>{s.label}</Text><Ionicons name={s.value === sort ? 'radio-button-on' : 'radio-button-off'} size={22} color="#8a1d4b" /></TouchableOpacity>)}<TouchableOpacity style={styles.sortOption} onPress={() => setSortOpen(false)}><Text style={styles.sortText}>Fechar</Text></TouchableOpacity></View></View></Modal>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fcf6f8' }, content: { paddingBottom: 24 }, header: { padding: 18, gap: 18 }, topline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, eyebrow: { fontSize: 10, letterSpacing: 2, color: '#966b4b', fontWeight: '700' }, title: { fontFamily: 'PlayfairDisplay', fontSize: 29, color: '#490e2c', marginTop: 5 }, actions: { flexDirection: 'row', gap: 5 }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  banner: { minHeight: 144, borderRadius: 20, padding: 22, justifyContent: 'center', gap: 9, overflow: 'hidden' }, goldLine: { width: 36, height: 2, backgroundColor: '#d8b573', marginBottom: 4 }, bannerTitle: { color: '#fff5ed', fontFamily: 'PlayfairDisplay', fontSize: 23, maxWidth: '78%' }, bannerCopy: { color: '#efced8', fontSize: 12 }, bannerMark: { position: 'absolute', right: 15, top: 14, color: '#ead0a0', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#ead8df', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, minHeight: 50 }, searchInput: { flex: 1, minWidth: 0, fontSize: 14, color: '#4b1730', paddingVertical: 13 }, categories: { gap: 12, paddingVertical: 2 }, category: { alignItems: 'center', gap: 8, width: 86 }, categoryImage: { width: 68, height: 68, borderRadius: 22, backgroundColor: '#f1e3e9', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#eddae2' }, categorySelected: { borderWidth: 2, borderColor: '#9a4c6b' }, categoryText: { textAlign: 'center', fontSize: 11, lineHeight: 15, color: '#644052', minHeight: 30 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, count: { color: '#805e6d', fontSize: 12 }, sortButton: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44 }, sortText: { color: '#6f1940', fontSize: 12, fontWeight: '600' }, row: { paddingHorizontal: 13, gap: 10 }, cell: { flex: 1, minWidth: 0, marginHorizontal: 5, marginBottom: 13 }, empty: { padding: 30, minHeight: 180, gap: 15, alignItems: 'center', justifyContent: 'center' }, emptyText: { fontSize: 14, lineHeight: 22, textAlign: 'center', color: '#896676' }, retry: { padding: 14, minHeight: 48, borderRadius: 12, backgroundColor: '#75183f' }, retryText: { color: '#fff', fontWeight: '600' }, footer: { padding: 23, alignItems: 'center' }, footerText: { fontSize: 11, letterSpacing: 0.7, color: '#a48391' },
  modal: { flex: 1, justifyContent: 'flex-end' }, scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: '#21091488' }, sheet: { padding: 24, paddingBottom: 40, backgroundColor: '#fff9fb', borderTopLeftRadius: 24, borderTopRightRadius: 24 }, sheetTitle: { fontSize: 20, fontFamily: 'PlayfairDisplay', color: '#490e2c', marginBottom: 14 }, sortOption: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
