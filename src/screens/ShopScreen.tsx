import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ImageSourcePropType,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { RootStackParamList } from '../navigation/RootStack';
import { useAuth } from '../auth/AuthContext';
import { countCartItems } from '../api/cartApi';
import Icon from '../components/Icon';
import { ApiProduct, fetchShopProducts } from '../api/shopApi';

import {
  BG, GOLD, GOLD_DARK, INK, WHITE, MUTED, LINE,
} from '../theme/colors';

/* ------------------------------------------------------------------ */
/* Data: products come from the API, mapped to Item in ONE place below  */
/* ------------------------------------------------------------------ */

type Gender = 'Women' | 'Men' | 'Unisex';
type Tag = 'NEW' | 'BEST SELLER' | 'SALE';

type Item = {
  id: string;
  category: string;
  name: string;
  sub: string;
  price: number;
  oldPrice?: number;
  tags: Tag[];
  rating: number;
  reviews: number;
  gender: Gender;
  brand: string;
  sizes: string[];
  images?: ImageSourcePropType[]; // up to 3 pictures
  tints: [string, string, string]; // placeholder colours behind the pictures
  createdAt: number; // milliseconds, used for "Newest"
};

// Used when a product has no picture the app can show (the API sends .svg for some).
const PRODUCT_IMG = require('../../assets/images/product.png');
const DEFAULT_TINTS: [string, string, string] = ['#E4DDD0', '#D9D2C4', '#CEC7B8'];

// Rs. 12,34,567 (Indian digit grouping); paise only when the amount has them.
const money = (n: number) => {
  const fixed = Number.isInteger(n) ? String(n) : n.toFixed(2);
  const [whole, paise] = fixed.split('.');
  const grouped =
    whole.length <= 3
      ? whole
      : `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${whole.slice(-3)}`;
  return `Rs. ${grouped}${paise ? `.${paise}` : ''}`;
};

const GENDER_WORDS = ['men', 'women', 'unisex'];
const HIDDEN_CATEGORIES = ['curatedarrival']; // collection flags, not shop categories
const NEW_DAYS = 30;
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

// "M-#FF0000" -> "M"
function sizeOfVariant(key: string): string {
  const cut = key.lastIndexOf('-#');
  return (cut > 0 ? key.slice(0, cut) : key.split('-')[0]).trim();
}

function genderOf(p: ApiProduct): Gender {
  const words = [
    ...(p.category ?? []),
    ...(p.details ?? []).filter(d => d.title?.toLowerCase() === 'gender').map(d => d.description),
  ].map(w => w.trim().toLowerCase());
  const men = words.includes('men');
  const women = words.includes('women');
  if (men && !women) return 'Men';
  if (women && !men) return 'Women';
  return 'Unisex';
}

function toItem(p: ApiProduct): Item {
  const variants = Object.entries(p.variant_prices ?? {});
  // Show the cheapest variant's price, with its marked price crossed out.
  const cheapest = variants.map(([, v]) => v).sort((a, b) => a.selling_price - b.selling_price)[0];
  const price = cheapest?.selling_price ?? p.selling_price ?? 0;
  const oldPrice = cheapest && cheapest.marked_price > price ? cheapest.marked_price : undefined;

  // The Image component cannot draw .svg files, so those fall back to the sample picture.
  const pics = (p.images ?? [])
    .map(i => i.url)
    .filter(u => u && !/\.svg(\?|$)/i.test(u))
    .slice(0, 3)
    .map(u => ({ uri: encodeURI(u) }));

  const created = p.createdAt ? new Date(p.createdAt).getTime() : 0;
  const isNew = created > 0 && Date.now() - created <= NEW_DAYS * 24 * 60 * 60 * 1000;
  const tags: Tag[] = [];
  if (isNew) tags.push('NEW');
  if (oldPrice) tags.push('SALE');

  const category =
    (p.category ?? []).find(c => {
      const w = c.trim().toLowerCase();
      return w && !GENDER_WORDS.includes(w) && !HIDDEN_CATEGORIES.includes(w);
    }) ?? 'General';

  return {
    id: p._id,
    category,
    name: p.name,
    sub: (p.description ?? '').trim(),
    price,
    oldPrice,
    tags,
    rating: p.rating ?? 0,
    reviews: p.reviewCount ?? 0,
    gender: genderOf(p),
    brand: p.brand?.name ?? 'Zylo',
    sizes: Array.from(new Set(variants.map(([k]) => sizeOfVariant(k)))),
    images: pics.length ? pics : [PRODUCT_IMG],
    tints: DEFAULT_TINTS,
    createdAt: created,
  };
}

const CATEGORY_COLORS = ['#D9C7B5', '#CFC8BE', '#C2BDB5', '#B9B1A8', '#A9A39B', '#8C8782'];

function sortSizes(list: string[]): string[] {
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s.toUpperCase());
    return i >= 0 ? i : 100 + (Number(s) || 0);
  };
  return [...list].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

const SEARCH_TERMS = [
  'wool coat',
  'cashmere sweater',
  'silk dress',
  'leather loafers',
  'tailored blazer',
  'wide-leg trousers',
  'knit sweater',
  'trench coat',
  'midi dress',
];

/* ------------------------------------------------------------------ */
/* Sorting + filtering                                                 */
/* ------------------------------------------------------------------ */

type SortKey = 'recommended' | 'newest' | 'priceLow' | 'priceHigh' | 'rating';
const SORTS: { key: SortKey; label: string; short: string }[] = [
  { key: 'recommended', label: 'Recommended', short: 'Recommended' },
  { key: 'newest', label: 'Newest', short: 'Newest' },
  { key: 'priceLow', label: 'Price: Low to High', short: 'Low to High' },
  { key: 'priceHigh', label: 'Price: High to Low', short: 'High to Low' },
  { key: 'rating', label: 'Top Rated', short: 'Top Rated' },
];

const GENDERS: Gender[] = ['Women', 'Men', 'Unisex'];
const PRICE_BANDS = [
  { id: 'low', label: 'Under Rs. 1,000', test: (p: number) => p < 1000 },
  { id: 'mid', label: 'Rs. 1,000 – 5,000', test: (p: number) => p >= 1000 && p <= 5000 },
  { id: 'high', label: 'Over Rs. 5,000', test: (p: number) => p > 5000 },
];
const RATING_OPTIONS = [
  { value: 0, label: 'Any rating' },
  { value: 4, label: '4★ & up' },
  { value: 4.5, label: '4.5★ & up' },
];

type Filters = {
  sort: SortKey;
  gender: Gender[];
  brand: string[];
  size: string[];
  price: string | null;
  minRating: number;
};

const EMPTY: Filters = { sort: 'recommended', gender: [], brand: [], size: [], price: null, minRating: 0 };

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter(x => x !== value) : [...list, value];
}

function runFilters(products: Item[], category: string, query: string, f: Filters): Item[] {
  const q = query.trim().toLowerCase();
  const band = PRICE_BANDS.find(b => b.id === f.price);
  let list = products.filter(p => {
    if (category !== 'All' && p.category !== category) return false;
    if (q && ![p.name, p.category, p.brand, p.sub].some(s => s.toLowerCase().includes(q))) return false;
    if (f.gender.length && !(f.gender.includes(p.gender) || p.gender === 'Unisex')) return false;
    if (f.brand.length && !f.brand.includes(p.brand)) return false;
    if (f.size.length && !p.sizes.some(s => f.size.includes(s))) return false;
    if (band && !band.test(p.price)) return false;
    if (f.minRating && p.rating < f.minRating) return false;
    return true;
  });
  if (f.sort === 'priceLow') list = [...list].sort((a, b) => a.price - b.price);
  if (f.sort === 'priceHigh') list = [...list].sort((a, b) => b.price - a.price);
  if (f.sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
  if (f.sort === 'newest') list = [...list].sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

function activeCount(f: Filters): number {
  return f.gender.length + f.brand.length + f.size.length + (f.price ? 1 : 0) + (f.minRating ? 1 : 0);
}

function relatedTerms(q: string): { title: string; terms: string[] } {
  const s = q.trim().toLowerCase();
  if (!s) return { title: 'Popular searches', terms: SEARCH_TERMS.slice(0, 6) };
  const tokens = s.split(/\s+/).filter(t => t.length > 1);
  const hits = SEARCH_TERMS.filter(t => t !== s && tokens.some(tok => t.includes(tok)));
  if (hits.length) return { title: 'Related searches', terms: hits.slice(0, 6) };
  return { title: 'You may also like', terms: SEARCH_TERMS.slice(0, 6) };
}

/* ------------------------------------------------------------------ */
/* Product card (swipeable images, corner tags, rating)                */
/* ------------------------------------------------------------------ */

const TAG_COLORS: Record<Tag, string> = { NEW: WHITE, 'BEST SELLER': '#F8D9A6', SALE: '#F3C6C0' };

type CardProps = {
  item: Item;
  cardW: number;
  imageH: number;
  wished: boolean;
  onToggleWish: () => void;
  onOpen: () => void;
};

function ProductCard({ item, cardW, imageH, wished, onToggleWish, onOpen }: CardProps) {
  const [page, setPage] = useState(0);
  const imageW = cardW - 2; // inside the 1px card border

  const pages = Math.max(1, Math.min(3, item.images?.length ?? 1));

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(Math.round(e.nativeEvent.contentOffset.x / imageW));

  return (
    <View style={[styles.card, { width: cardW }]}>
      <View style={{ height: imageH }}>
        <ScrollView
          horizontal
          pagingEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onEnd}>
          {Array.from({ length: pages }, (_, i) => i).map(i => {
            const pic = item.images?.[i];
            return (
              <Pressable
                key={i}
                onPress={onOpen}
                style={{ width: imageW, height: imageH, backgroundColor: item.tints[i] }}>
                {pic ? (
                  <Image
                    source={pic}
                    style={[styles.pageImage, { width: imageW, height: imageH }]}
                    resizeMode="cover"
                  />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Tags: upper-left corner */}
        <View style={styles.tags} pointerEvents="none">
          {item.tags.map(t => (
            <View key={t} style={[styles.tag, { backgroundColor: TAG_COLORS[t] }]}>
              <Text style={styles.tagText}>{t}</Text>
            </View>
          ))}
        </View>

        {/* Heart: upper-right corner */}
        <Pressable style={styles.heart} onPress={onToggleWish} hitSlop={6}>
          {wished ? (
            <Text style={styles.heartFilled}>♥</Text>
          ) : (
            <Icon name="heart" size={15} color={INK} />
          )}
        </Pressable>

        {/* Image dots */}
        {pages > 1 ? (
          <View style={styles.pageDots} pointerEvents="none">
            {Array.from({ length: pages }, (_, i) => i).map(i => (
              <View key={i} style={[styles.pageDot, i === page && styles.pageDotOn]} />
            ))}
          </View>
        ) : null}
      </View>

      <Pressable style={styles.info} onPress={onOpen}>
        <Text style={styles.category}>{item.category.toUpperCase()}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {item.sub}
        </Text>

        {/* Reviews */}
        <View style={styles.ratingRow}>
          {item.reviews > 0 ? (
            <>
              <Text style={styles.star}>★</Text>
              <Text style={styles.ratingValue}>{item.rating.toFixed(1)}</Text>
              <Text style={styles.ratingCount}>({item.reviews})</Text>
            </>
          ) : (
            <Text style={styles.ratingCount}>No reviews yet</Text>
          )}
        </View>

        <View style={styles.priceRow}>
          <View style={styles.priceCol}>
            <Text style={styles.price}>{money(item.price)}</Text>
            {item.oldPrice ? <Text style={styles.oldPrice}>{money(item.oldPrice)}</Text> : null}
          </View>
          {/* TODO: add to cart */}
          <Pressable style={styles.plus} hitSlop={6}>
            <Icon name="plus" size={16} />
          </Pressable>
        </View>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Sort & filter sheet                                                 */
/* ------------------------------------------------------------------ */

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.sheetChip, on && styles.sheetChipOn]}>
      <Text style={[styles.sheetChipText, on && styles.sheetChipTextOn]}>{label}</Text>
    </Pressable>
  );
}

type SheetProps = {
  visible: boolean;
  draft: Filters;
  setDraft: (f: Filters) => void;
  resultCount: number;
  brands: string[];
  sizes: string[];
  onApply: () => void;
  onClose: () => void;
};

function FilterSheet({ visible, draft, setDraft, resultCount, brands, sizes, onApply, onClose }: SheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>Filter</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Icon name="x" size={22} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
            {/* Brand */}
            <Text style={styles.sheetLabel}>BRAND</Text>
            <View style={styles.chipWrap}>
              {brands.map(b => (
                <Chip key={b} label={b} on={draft.brand.includes(b)} onPress={() => setDraft({ ...draft, brand: toggle(draft.brand, b) })} />
              ))}
            </View>

            {/* Size */}
            <Text style={styles.sheetLabel}>SIZE</Text>
            <View style={styles.chipWrap}>
              {sizes.map(s => (
                <Chip key={s} label={s} on={draft.size.includes(s)} onPress={() => setDraft({ ...draft, size: toggle(draft.size, s) })} />
              ))}
            </View>

            {/* Price */}
            <Text style={styles.sheetLabel}>PRICE</Text>
            <View style={styles.chipWrap}>
              {PRICE_BANDS.map(b => (
                <Chip
                  key={b.id}
                  label={b.label}
                  on={draft.price === b.id}
                  onPress={() => setDraft({ ...draft, price: draft.price === b.id ? null : b.id })}
                />
              ))}
            </View>

            {/* Rating */}
            <Text style={styles.sheetLabel}>CUSTOMER RATING</Text>
            <View style={styles.chipWrap}>
              {RATING_OPTIONS.map(r => (
                <Chip key={r.value} label={r.label} on={draft.minRating === r.value} onPress={() => setDraft({ ...draft, minRating: r.value })} />
              ))}
            </View>
          </ScrollView>

          <View style={styles.sheetFooter}>
            <Pressable onPress={() => setDraft({ ...EMPTY, sort: draft.sort, gender: draft.gender })} hitSlop={8}>
              <Text style={styles.reset}>Reset all</Text>
            </Pressable>
            <Pressable style={styles.applyBtn} onPress={onApply}>
              <Text style={styles.applyText}>
                SHOW {resultCount} {resultCount === 1 ? 'ITEM' : 'ITEMS'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Quick sheets: Sort and Gender (opened from the bottom bar)          */
/* ------------------------------------------------------------------ */

function QuickSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Icon name="x" size={22} />
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function SortSheet({
  visible,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value: SortKey;
  onSelect: (k: SortKey) => void;
  onClose: () => void;
}) {
  return (
    <QuickSheet visible={visible} title="Sort by" onClose={onClose}>
      <View style={styles.quickBody}>
        {SORTS.map(s => {
          const on = value === s.key;
          return (
            <Pressable key={s.key} style={styles.radioRow} onPress={() => onSelect(s.key)}>
              <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
              <Text style={[styles.radioText, on && styles.radioTextOn]}>{s.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </QuickSheet>
  );
}

function GenderSheet({
  visible,
  value,
  resultCount,
  onToggle,
  onClear,
  onClose,
}: {
  visible: boolean;
  value: Gender[];
  resultCount: number;
  onToggle: (g: Gender) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <QuickSheet visible={visible} title="Gender" onClose={onClose}>
      <View style={styles.quickBody}>
        <View style={styles.chipWrap}>
          {GENDERS.map(g => (
            <Chip key={g} label={g} on={value.includes(g)} onPress={() => onToggle(g)} />
          ))}
        </View>
      </View>
      <View style={styles.sheetFooter}>
        <Pressable onPress={onClear} hitSlop={8}>
          <Text style={styles.reset}>Clear</Text>
        </Pressable>
        <Pressable style={styles.applyBtn} onPress={onClose}>
          <Text style={styles.applyText}>
            SHOW {resultCount} {resultCount === 1 ? 'ITEM' : 'ITEMS'}
          </Text>
        </Pressable>
      </View>
    </QuickSheet>
  );
}

/* ------------------------------------------------------------------ */
/* Top bar (logo + wishlist, bag, account)                             */
/* ------------------------------------------------------------------ */

// Pulls the first number out of the "Count Cart Items" answer ({count: 3}, 3, {total: 3} ...).
const numberFrom = (data: unknown): number => {
  if (typeof data === 'number') return data;
  if (typeof data === 'string' && data.trim() !== '' && !Number.isNaN(Number(data))) return Number(data);
  if (data && typeof data === 'object') {
    for (const v of Object.values(data as Record<string, unknown>)) {
      const n = numberFrom(v);
      if (n > 0) return n;
    }
  }
  return 0;
};

function TopBar({ title, subtitle }: { title: string; subtitle: string }) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { accessToken } = useAuth();
  const [count, setCount] = useState(0);

  const goToTab = (screen: string) => navigation.navigate('Tabs', { screen } as never);

  // Same bag count as the main top bar: the real one from the server.
  useFocusEffect(
    useCallback(() => {
      if (!accessToken) {
        setCount(0);
        return undefined;
      }
      let alive = true;
      countCartItems(accessToken)
        .then(data => {
          if (alive) setCount(numberFrom(data));
        })
        .catch(() => {
          // The bar still works without the number.
        });
      return () => {
        alive = false;
      };
    }, [accessToken]),
  );

  return (
    <View style={styles.topBar}>
      <Pressable
        onPress={() => navigation.navigate('Home')}
        hitSlop={10}
        style={styles.backBtn}
        accessibilityRole="button"
        accessibilityLabel="Go back">
        <Icon name="chevron-left" size={26} color={INK} />
      </Pressable>
      <View style={styles.topTitleWrap}>
        <Text style={styles.topTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.topSub}>{subtitle}</Text>
      </View>
      <View style={styles.topIcons}>
        <Pressable onPress={() => goToTab('Wishlist')} hitSlop={10} style={styles.topBtn}>
          <Icon name="heart" size={22} color={INK} />
        </Pressable>
        <Pressable onPress={() => goToTab('Cart')} hitSlop={10} style={styles.topBtn}>
          <Icon name="shopping-bag" size={22} color={INK} />
          {count > 0 ? (
            <View style={styles.bagBadge}>
              <Text style={styles.bagBadgeText}>{count}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable onPress={() => goToTab('Account')} hitSlop={10} style={styles.topAvatar}>
          <Icon name="user" size={15} color={WHITE} />
        </Pressable>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function ShopScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const tabNav = useNavigation<BottomTabNavigationProp<ParamListBase>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Hide the bottom tab bar while this page is open (the bar belongs to the focused screen).
  useLayoutEffect(() => {
    tabNav.setOptions({ tabBarStyle: { display: 'none' } });
  }, [tabNav]);

  const [cols, setCols] = useState<1 | 2>(2);
  const cardW = cols === 2 ? Math.floor((width - 24 - 12) / 2) : width - 24;
  const imageH = cols === 2 ? 190 : Math.round(cardW * 0.85);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const [wished, setWished] = useState<Record<string, boolean>>({});

  const [products, setProducts] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await fetchShopProducts();
      setProducts(rows.filter(r => r.active !== false).map(toItem));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Category chips, brands and sizes come from the products that were loaded.
  const categories = useMemo(() => {
    const names = Array.from(new Set(products.map(p => p.category)));
    return [
      { id: 'All', name: 'All', color: '#E4DDD0' },
      ...names.map((n, i) => ({ id: n, name: n, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] })),
    ];
  }, [products]);
  const brands = useMemo(() => Array.from(new Set(products.map(p => p.brand))).sort(), [products]);
  const sizes = useMemo(() => sortSizes(Array.from(new Set(products.flatMap(p => p.sizes)))), [products]);

  const items = useMemo(() => runFilters(products, category, query, filters), [products, category, query, filters]);
  const draftCount = useMemo(() => runFilters(products, category, query, draft).length, [products, category, query, draft]);
  const related = relatedTerms(query);
  const nFilters = activeCount(filters);
  const sortShort = SORTS.find(s => s.key === filters.sort)?.short ?? 'Recommended';

  const openSheet = () => {
    setDraft(filters);
    setSheetOpen(true);
  };
  const applySheet = () => {
    setFilters(draft);
    setSheetOpen(false);
  };

  const openProduct = (id: string) => navigation.navigate('ProductDetail', { productId: id });

  // Removable chips for every active filter
  const applied: { key: string; label: string; remove: () => void }[] = [
    ...filters.gender.map(g => ({ key: `g-${g}`, label: g, remove: () => setFilters({ ...filters, gender: toggle(filters.gender, g) }) })),
    ...filters.brand.map(b => ({ key: `b-${b}`, label: b, remove: () => setFilters({ ...filters, brand: toggle(filters.brand, b) }) })),
    ...filters.size.map(s => ({ key: `s-${s}`, label: `Size ${s}`, remove: () => setFilters({ ...filters, size: toggle(filters.size, s) }) })),
  ];
  const band = PRICE_BANDS.find(b => b.id === filters.price);
  if (band) applied.push({ key: 'price', label: band.label, remove: () => setFilters({ ...filters, price: null }) });
  if (filters.minRating) applied.push({ key: 'rating', label: `${filters.minRating}★ & up`, remove: () => setFilters({ ...filters, minRating: 0 }) });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopBar
        title={category === 'All' ? 'Shop' : category}
        subtitle={`${items.length} ${items.length === 1 ? 'Product' : 'Products'}`}
      />

      <FlatList
        data={items}
        keyExtractor={i => i.id}
        renderItem={({ item }) => (
          <ProductCard
            item={item}
            cardW={cardW}
            imageH={imageH}
            wished={!!wished[item.id]}
            onToggleWish={() => setWished(w => ({ ...w, [item.id]: !w[item.id] }))}
            onOpen={() => openProduct(item.id)}
          />
        )}
        key={cols}
        numColumns={cols}
        columnWrapperStyle={cols === 2 ? styles.column : undefined}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            {/* Search + filter button */}
            <View style={styles.searchRow}>
              <View style={styles.search}>
                <Icon name="search" size={18} color={MUTED} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search clothing, shoes, accessories..."
                  placeholderTextColor={MUTED}
                  style={styles.searchInput}
                />
                {query ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <Icon name="x" size={18} color={MUTED} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            {/* Related searches */}
            <Text style={styles.relatedTitle}>{related.title.toUpperCase()}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedRow}>
              {related.terms.map(t => (
                <Pressable key={t} style={styles.relatedChip} onPress={() => setQuery(t)}>
                  <Icon name="search" size={12} color={MUTED} />
                  <Text style={styles.relatedText}>{t}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Category cards */}
            <Text style={styles.sectionTitle}>Shop by Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {categories.map(c => {
                const on = category === c.id;
                return (
                  <Pressable key={c.id} style={styles.catItem} onPress={() => setCategory(c.id)}>
                    <View style={[styles.catBox, { backgroundColor: c.color }, on && styles.catBoxOn]} />
                    <Text style={[styles.catLabel, on && styles.catLabelOn]}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Collection header + sort */}
            <View style={styles.collectionRow}>
              <Text style={styles.collection}>
                {category === 'All' ? 'Collection' : category} <Text style={styles.count}>{items.length} ITEMS</Text>
              </Text>
            </View>

            {/* Applied filters */}
            {applied.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.appliedRow}>
                {applied.map(a => (
                  <Pressable key={a.key} style={styles.appliedChip} onPress={a.remove}>
                    <Text style={styles.appliedText}>{a.label}</Text>
                    <Icon name="x" size={12} color={WHITE} />
                  </Pressable>
                ))}
                <Pressable onPress={() => setFilters({ ...EMPTY, sort: filters.sort })} hitSlop={8} style={styles.clearBtn}>
                  <Text style={styles.clearText}>Clear all</Text>
                </Pressable>
              </ScrollView>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator color={INK} />
              <Text style={styles.emptySub}>Loading products…</Text>
            </View>
          ) : loadError ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Could not load products</Text>
              <Text style={styles.emptySub}>{loadError}</Text>
              <Pressable style={styles.retryBtn} onPress={load}>
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No pieces match your search</Text>
              <Text style={styles.emptySub}>Try a related search or clear your filters.</Text>
            </View>
          )
        }
        ListFooterComponent={
          <View style={styles.promo}>
            <View style={styles.promoText}>
              <Text style={styles.promoKicker}>FALL CAPSULE</Text>
              <Text style={styles.promoTitle}>Refined Essentials</Text>
              <Text style={styles.promoSub}>Timeless tailoring built to outlast seasons.</Text>
              {/* TODO: open lookbook */}
              <Pressable>
                <Text style={styles.promoLink}>Explore Lookbook  →</Text>
              </Pressable>
            </View>
            <View style={styles.promoImage} />
          </View>
        }
      />

      {/* Sticky bottom bar: layout, Gender, Sort, Filter */}
      <View style={[styles.bar, { height: 58 + insets.bottom, paddingBottom: insets.bottom }]}>
        <Pressable
          style={styles.barLayout}
          onPress={() => setCols(c => (c === 2 ? 1 : 2))}
          accessibilityRole="button"
          accessibilityLabel="Change layout">
          <Icon name={cols === 2 ? 'grid' : 'square'} size={20} color={INK} />
        </Pressable>
        <View style={styles.barDivider} />
        <Pressable style={styles.barBtn} onPress={() => setGenderOpen(true)} accessibilityRole="button">
          <View style={styles.barColCenter}>
            <Text style={styles.barLabel}>Gender</Text>
            {filters.gender.length > 0 ? (
              <Text style={styles.barValue} numberOfLines={1}>
                {filters.gender.join(', ')}
              </Text>
            ) : null}
          </View>
        </Pressable>
        <View style={styles.barDivider} />
        <Pressable style={styles.barBtn} onPress={() => setSortOpen(true)} accessibilityRole="button">
          <View style={styles.sortIcon}>
            <Icon name="bar-chart-2" size={17} color={INK} />
          </View>
          <View style={styles.barCol}>
            <Text style={styles.barLabel}>Sort</Text>
            <Text style={styles.barValue} numberOfLines={1}>
              {sortShort}
            </Text>
          </View>
        </Pressable>
        <View style={styles.barDivider} />
        <Pressable style={styles.barBtn} onPress={openSheet} accessibilityRole="button">
          <Icon name="filter" size={17} color={INK} />
          <Text style={[styles.barLabel, styles.barLabelGap]}>Filter</Text>
          {nFilters > 0 ? (
            <View style={styles.barBadge}>
              <Text style={styles.filterBadgeText}>{nFilters}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <SortSheet
        visible={sortOpen}
        value={filters.sort}
        onSelect={k => {
          setFilters({ ...filters, sort: k });
          setSortOpen(false);
        }}
        onClose={() => setSortOpen(false)}
      />
      <GenderSheet
        visible={genderOpen}
        value={filters.gender}
        resultCount={items.length}
        onToggle={g => setFilters({ ...filters, gender: toggle(filters.gender, g) })}
        onClear={() => setFilters({ ...filters, gender: [] })}
        onClose={() => setGenderOpen(false)}
      />

      <FilterSheet
        visible={sheetOpen}
        draft={draft}
        setDraft={setDraft}
        resultCount={draftCount}
        brands={brands}
        sizes={sizes}
        onApply={applySheet}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  list: { paddingHorizontal: 12, paddingBottom: 24 },
  column: { justifyContent: 'space-between' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  backBtn: { width: 34, marginLeft: -6 },
  topTitleWrap: { flex: 1, marginRight: 8 },
  topTitle: { fontSize: 17, fontWeight: '800', color: INK },
  topSub: { fontSize: 10, color: MUTED, marginTop: 1 },
  topIcons: { flexDirection: 'row', alignItems: 'center' },
  topBtn: { marginLeft: 18 },
  bagBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bagBadgeText: { fontSize: 9, fontWeight: '800', color: WHITE },
  topAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 18,
  },

  searchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    height: 44,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 11, color: INK, marginLeft: 8, paddingVertical: 0 },
  filterBadgeText: { fontSize: 9, fontWeight: '800', color: WHITE },

  relatedTitle: { fontSize: 8, letterSpacing: 1.2, color: MUTED, marginTop: 14, marginBottom: 8 },
  relatedRow: { paddingRight: 8 },
  relatedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  relatedText: { fontSize: 10, color: INK, marginLeft: 6 },

  sectionTitle: { fontSize: 14, fontWeight: '800', color: INK, marginTop: 20, marginBottom: 12 },
  catRow: { paddingRight: 8 },
  catItem: { alignItems: 'center', marginRight: 14 },
  catBox: { width: 70, height: 70, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  catBoxOn: { borderColor: INK },
  catLabel: { fontSize: 9, color: MUTED, marginTop: 6 },
  catLabelOn: { color: INK, fontWeight: '800' },

  collectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 12,
  },
  collection: { fontSize: 14, fontWeight: '800', color: INK },
  count: { fontSize: 8, fontWeight: '600', color: MUTED, letterSpacing: 0.6 },

  appliedRow: { paddingBottom: 12, alignItems: 'center' },
  appliedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INK,
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginRight: 8,
  },
  appliedText: { fontSize: 9, fontWeight: '700', color: WHITE, marginRight: 6 },
  clearBtn: { paddingHorizontal: 6 },
  clearText: { fontSize: 9, fontWeight: '700', color: GOLD_DARK },

  /* card */
  card: {
    backgroundColor: WHITE,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: LINE,
  },
  pageImage: { position: 'absolute', top: 0, left: 0 },
  tags: { position: 'absolute', top: 8, left: 8 },
  tag: { borderRadius: 4, paddingVertical: 2, paddingHorizontal: 6, marginBottom: 4, alignSelf: 'flex-start' },
  tagText: { fontSize: 7, fontWeight: '800', letterSpacing: 0.8, color: INK },
  heartFilled: { fontSize: 15, color: '#D6334A' },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageDots: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  pageDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)', marginHorizontal: 2 },
  pageDotOn: { backgroundColor: WHITE, width: 12 },
  info: { padding: 10 },
  category: { fontSize: 7, letterSpacing: 0.8, color: MUTED },
  name: { fontSize: 12, fontWeight: '800', color: INK, marginTop: 3 },
  sub: { fontSize: 9, color: MUTED, marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  star: { fontSize: 11, color: GOLD },
  ratingValue: { fontSize: 10, fontWeight: '800', color: INK, marginLeft: 4 },
  ratingCount: { fontSize: 9, color: MUTED, marginLeft: 3 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  priceCol: { flexDirection: 'row', alignItems: 'baseline' },
  price: { fontSize: 13, fontWeight: '800', color: INK },
  oldPrice: { fontSize: 9, color: MUTED, textDecorationLine: 'line-through', marginLeft: 6 },
  plus: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1EDE4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyBox: { alignItems: 'center', paddingVertical: 30 },
  retryBtn: { backgroundColor: INK, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 22, marginTop: 14 },
  retryText: { color: WHITE, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  emptyTitle: { fontSize: 13, fontWeight: '800', color: INK },
  emptySub: { fontSize: 10, color: MUTED, marginTop: 6 },

  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 4,
  },
  promoText: { flex: 1, paddingRight: 10 },
  promoKicker: { fontSize: 7, fontWeight: '800', letterSpacing: 1.2, color: GOLD_DARK },
  promoTitle: { fontSize: 15, fontWeight: '800', color: INK, marginTop: 4 },
  promoSub: { fontSize: 9, lineHeight: 13, color: MUTED, marginTop: 4 },
  promoLink: { fontSize: 9, fontWeight: '800', color: INK, marginTop: 10 },
  promoImage: { width: 80, height: 70, borderRadius: 10, backgroundColor: '#D8C9B4' },

  /* bottom bar */
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderTopWidth: 1,
    borderTopColor: LINE,
  },
  barLayout: { width: 52, height: 58, alignItems: 'center', justifyContent: 'center' },
  barDivider: { width: 1, height: 28, backgroundColor: LINE },
  barBtn: {
    flex: 1,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  barCol: { marginLeft: 8 },
  barColCenter: { alignItems: 'center' },
  barLabel: { fontSize: 12, fontWeight: '700', color: INK },
  barLabelGap: { marginLeft: 8 },
  barValue: { fontSize: 10, fontWeight: '700', color: GOLD_DARK, marginTop: 1, maxWidth: 86 },
  sortIcon: { transform: [{ rotate: '90deg' }] },
  barBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    marginLeft: 6,
  },

  /* sheet */
  quickBody: { paddingHorizontal: 18, paddingBottom: 22 },
  modalWrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const), backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: BG,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '86%',
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
  },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: INK },
  sheetBody: { paddingHorizontal: 18, paddingBottom: 16 },
  sheetLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1.2, color: MUTED, marginTop: 18, marginBottom: 10 },
  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: MUTED,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: INK },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: INK },
  radioText: { fontSize: 12, color: MUTED, marginLeft: 12 },
  radioTextOn: { color: INK, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  sheetChip: {
    backgroundColor: WHITE,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: LINE,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
    marginBottom: 8,
  },
  sheetChipOn: { backgroundColor: INK, borderColor: INK },
  sheetChipText: { fontSize: 11, fontWeight: '600', color: INK },
  sheetChipTextOn: { color: WHITE },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderTopColor: LINE,
  },
  reset: { fontSize: 12, fontWeight: '700', color: INK, textDecorationLine: 'underline' },
  applyBtn: {
    backgroundColor: INK,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  applyText: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, color: WHITE },
});