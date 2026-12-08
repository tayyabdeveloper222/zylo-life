import React, { ElementRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ParamListBase,
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import Icon, { IconName } from '../components/Icon';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { addToCart } from '../api/cartApi';
import { ApiProduct, fetchShopProducts } from '../api/shopApi';

// Change to '₹' if you prefer the symbol over "Rs."
const CURRENCY_LABEL = 'Rs. ';

/* -------------------------------------------------------------------------- */
/*  2. DATA SHAPE: what this screen needs. The UI below only reads these.      */
/* -------------------------------------------------------------------------- */
type ColorOption = {
  id: string;
  name: string; // used for accessibility and the cart, not shown on screen
  // Photo of the product in this colour (shown inside the selectable box).
  // Empty = placeholder box while we build the UI.
  thumb?: string;
  hex?: string; // the real colour (from the API), drawn as a swatch when there is no photo
};
type VariantOption = { size: string; color: string; price: number; originalPrice?: number };
type SizeOption = { label: string; eu?: string; inStock: boolean };
type Perk = { icon: IconName; title: string; subtitle: string };
type SpecRow = { label: string; value: string };
type SizeChartRow = { size: string; chest: string; waist: string; length: string };
type Review = {
  id: string;
  author: string;
  rating: number;
  title?: string;
  body: string;
  date: string;
  verified?: boolean;
  sizePurchased?: string;
  colorName?: string;
};
type CardProduct = {
  id: string;
  brand: string;
  name: string;
  price: number;
  originalPrice?: number;
  image?: string;
  placeholderColor?: string;
  rating?: number;
  reviewCount?: number;
};
type Product = {
  id: string;
  sku?: string;
  brand: string;
  name: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  collectionTag?: string;
  images: string[];
  placeholderColor?: string;
  rating?: number;
  reviewCount?: number;
  ratingBreakdown?: Record<number, number>; // { 5: 71, 4: 10, 3: 2, 2: 1, 1: 0 }
  reviews: Review[];
  colors: ColorOption[];
  sizes: SizeOption[];
  sizeChart: SizeChartRow[];
  lowStock?: boolean;
  modelNote?: string;
  perks: Perk[];
  description?: string;
  highlights: string[];
  specs: SpecRow[];
  careNotes: string[];
  deliveryNotes: string[];
  related: CardProduct[];
  similar: CardProduct[];
  variants?: VariantOption[]; // every size + colour that exists, with its own price
  fromApi?: boolean; // false for the built-in sample products
};

/* -------------------------------------------------------------------------- */
/*  3. API: the only place that talks to the server                            */
/* -------------------------------------------------------------------------- */
// Pictures the Image component can draw (it cannot draw .svg files).
const usableImages = (p: ApiProduct): string[] =>
  (p.images ?? [])
    .map(i => i.url)
    .filter(u => u && !/\.svg(\?|$)/i.test(u))
    .map(u => encodeURI(u));

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
function sortSizes(list: string[]): string[] {
  const rank = (x: string) => {
    const i = SIZE_ORDER.indexOf(x.toUpperCase());
    return i >= 0 ? i : 100 + (Number(x) || 0);
  };
  return [...list].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

function cheapestOf(p: ApiProduct) {
  const list = Object.values(p.variant_prices ?? {}).sort((a, b) => a.selling_price - b.selling_price);
  const v = list[0];
  const price = v?.selling_price ?? p.selling_price ?? 0;
  return { price, originalPrice: v && v.marked_price > price ? v.marked_price : undefined };
}

function toCard(p: ApiProduct): CardProduct {
  const { price, originalPrice } = cheapestOf(p);
  return {
    id: p._id,
    brand: p.brand?.name ?? '',
    name: p.name,
    price,
    originalPrice,
    image: usableImages(p)[0],
    rating: p.rating || undefined,
    reviewCount: p.reviewCount || undefined,
  };
}

// Maps one API product to what this screen needs. Anything the API does not send
// (size chart, perks, care notes, reviews) stays empty and its section is hidden.
function fromApi(p: ApiProduct, all: ApiProduct[]): Product {
  const variants: VariantOption[] = Object.entries(p.variant_prices ?? {}).map(([key, v]) => {
    const cut = key.lastIndexOf('-#'); // "M-#FF0000" -> size "M", colour "#FF0000"
    return {
      size: (cut > 0 ? key.slice(0, cut) : key.split('-')[0]).trim(),
      color: cut > 0 ? key.slice(cut + 1) : key.split('-').slice(1).join('-'),
      price: v.selling_price,
      originalPrice: v.marked_price > v.selling_price ? v.marked_price : undefined,
    };
  });

  // Stock per size (the list repeats once per colour, so take the largest).
  const stock: Record<string, number> = {};
  (p.sizes ?? []).forEach(s => {
    stock[s.size] = Math.max(stock[s.size] ?? 0, s.quantity);
  });
  const hasStockInfo = Object.keys(stock).length > 0;

  const sizes: SizeOption[] = sortSizes(Array.from(new Set(variants.map(v => v.size)))).map(label => ({
    label,
    inStock: hasStockInfo ? (stock[label] ?? 0) > 0 : true,
  }));
  const colors: ColorOption[] = Array.from(new Set(variants.map(v => v.color)))
    .filter(Boolean)
    .map(c => ({ id: c, name: c, hex: c }));

  const { price, originalPrice } = cheapestOf(p);
  const others = all.filter(o => o._id !== p._id);
  const sameCategory = others.filter(o => o.category?.[0] && o.category[0] === p.category?.[0]);
  const deliveryNotes = MOCK_PRODUCTS[DEFAULT_ID].deliveryNotes;

  return {
    id: p._id,
    sku: p.SKU,
    brand: p.brand?.name ?? '',
    name: p.name,
    price,
    originalPrice,
    images: usableImages(p).slice(0, 6),
    rating: p.rating || undefined,
    reviewCount: p.reviewCount || undefined,
    reviews: [],
    colors,
    sizes,
    variants,
    sizeChart: [],
    lowStock: hasStockInfo && Object.values(stock).some(q => q > 0 && q <= 3),
    perks: [],
    description: p.description,
    highlights: [],
    specs: [
      ...(p.SKU ? [{ label: 'Style code', value: p.SKU }] : []),
      ...(p.details ?? []).map(d => ({ label: d.title, value: d.description })),
    ],
    careNotes: [],
    deliveryNotes,
    related: others.slice(0, 4).map(toCard),
    similar: (sameCategory.length ? sameCategory : others).slice(0, 6).map(toCard),
    fromApi: true,
  };
}

// Safety net: any list the server (or an old hot-reloaded state) leaves out
// becomes an empty list, so the screen can never crash on a missing field.
function withDefaults(p: Product): Product {
  return {
    ...p,
    images: p.images ?? [],
    reviews: p.reviews ?? [],
    colors: p.colors ?? [],
    sizes: p.sizes ?? [],
    sizeChart: p.sizeChart ?? [],
    perks: p.perks ?? [],
    highlights: p.highlights ?? [],
    specs: p.specs ?? [],
    careNotes: p.careNotes ?? [],
    deliveryNotes: p.deliveryNotes ?? [],
    related: p.related ?? [],
    similar: p.similar ?? [],
  };
}

let catalogue: ApiProduct[] | null = null; // loaded once, reused for every product page

async function fetchProduct(id: string): Promise<Product> {
  try {
    catalogue = catalogue ?? (await fetchShopProducts());
  } catch (e) {
    // The sample products (opened from Home) still work without the server.
    if (!MOCK_PRODUCTS[id]) {
      throw e;
    }
  }
  const real = catalogue?.find(p => p._id === id);
  if (real && catalogue) {
    return withDefaults(fromApi(real, catalogue));
  }
  // Any other id opens a sample product while Home is still static.
  return withDefaults({ ...(MOCK_PRODUCTS[id] ?? MOCK_PRODUCTS[DEFAULT_ID]), id });
}

function useProduct(id: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchProduct(id)
      .then(p => {
        if (!cancelled) {
          setProduct(p);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Something went wrong.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const reload = useCallback(() => setAttempt(a => a + 1), []);
  return { product, loading, error, reload };
}

/* -------------------------------------------------------------------------- */
/*  4. SAMPLE DATA: only used for Home's sample products; delete when Home is live  */
/* -------------------------------------------------------------------------- */
const DEFAULT_ID = 'p7';

type Blank = Pick<
  Product,
  | 'perks'
  | 'highlights'
  | 'specs'
  | 'careNotes'
  | 'deliveryNotes'
  | 'sizeChart'
  | 'reviews'
  | 'related'
  | 'similar'
>;
const BLANK: Blank = {
  perks: [],
  highlights: [],
  specs: [],
  careNotes: [],
  deliveryNotes: [],
  sizeChart: [],
  reviews: [],
  related: [],
  similar: [],
};

const MOCK_PRODUCTS: Record<string, Product> = {
  p7: {
    id: 'p7',
    sku: 'ZA-CC-0725',
    brand: 'ZYLO ATELIER',
    name: 'Sculpted Double-Faced Cashmere Coat',
    price: 56499,
    originalPrice: 74999,
    badge: 'ICONIC ATELIER EDITION',
    collectionTag: 'Runway SS25',
    images: ['', '', '', ''],
    placeholderColor: '#BDB5AA',
    rating: 4.8,
    reviewCount: 84,
    ratingBreakdown: { 5: 71, 4: 10, 3: 2, 2: 1, 1: 0 },
    reviews: [
      {
        id: 'r1',
        author: 'Aanya M.',
        rating: 5,
        title: 'Worth every rupee',
        body: 'The drape is unreal. It feels incredibly soft yet holds its shape, and the hand-finished seams make it look far more expensive than it already is. Got compliments on the first day.',
        date: '24 Nov 2026',
        verified: true,
        sizePurchased: 'S',
        colorName: 'Camel Sand',
      },
      {
        id: 'r2',
        author: 'Rohan K.',
        rating: 5,
        title: 'Perfect winter coat',
        body: 'Warm without being heavy. I am 5\'11" and the M fits with room for a sweater underneath. Delivery to Gurugram took three days.',
        date: '16 Nov 2026',
        verified: true,
        sizePurchased: 'M',
        colorName: 'Noir Charcoal',
      },
      {
        id: 'r3',
        author: 'Meera S.',
        rating: 4,
        title: 'Beautiful, slightly oversized',
        body: 'Gorgeous fabric and finishing. The cocoon fit is more oversized than I expected, so consider sizing down if you want a cleaner line.',
        date: '02 Nov 2026',
        verified: true,
        sizePurchased: 'S',
        colorName: 'Ivory Mist',
      },
      {
        id: 'r4',
        author: 'Karan T.',
        rating: 5,
        body: 'Packaging, fabric and stitching are all top class. The horn buttons feel premium.',
        date: '27 Oct 2026',
        verified: true,
        sizePurchased: 'L',
        colorName: 'Noir Charcoal',
      },
      {
        id: 'r5',
        author: 'Ishita B.',
        rating: 3,
        title: 'Lovely, but dry clean only',
        body: 'The coat itself is stunning. Just be aware it needs dry cleaning and a gentle brush after wear.',
        date: '19 Oct 2026',
        sizePurchased: 'XS',
        colorName: 'Camel Sand',
      },
    ],
    colors: [
      // Put the product photo for each colour in `thumb` (URL).
      { id: 'noir', name: 'Noir Charcoal', thumb: '' },
      { id: 'camel', name: 'Camel Sand', thumb: '' },
      { id: 'ivory', name: 'Ivory Mist', thumb: '' },
    ],
    sizes: [
      { label: 'XS', eu: 'EU 34', inStock: true },
      { label: 'S', eu: 'EU 36', inStock: true },
      { label: 'M', eu: 'EU 38', inStock: true },
      { label: 'L', eu: 'EU 40', inStock: true },
      { label: 'XL', eu: 'EU 42', inStock: false },
    ],
    sizeChart: [
      { size: 'XS', chest: '92', waist: '76', length: '110' },
      { size: 'S', chest: '96', waist: '80', length: '112' },
      { size: 'M', chest: '100', waist: '84', length: '114' },
      { size: 'L', chest: '104', waist: '88', length: '116' },
      { size: 'XL', chest: '108', waist: '92', length: '118' },
    ],
    lowStock: true,
    modelNote: `Model is 178 cm / 5'10" and wears size S in a relaxed atelier silhouette.`,
    perks: [
      { icon: 'shield', title: '100% CASHMERE', subtitle: 'Grade-A Mongolian' },
      { icon: 'scissors', title: 'HAND-STITCHED', subtitle: 'Atelier Milan' },
      { icon: 'truck', title: 'EXPRESS DELIVERY', subtitle: 'Complimentary' },
    ],
    description:
      'Crafted from two layers of featherweight yet dense Mongolian cashmere, split and rolled inward by hand along every seam. Designed with an intentional cocoon drape, dropped raglan shoulders, and deep welt pockets.',
    highlights: [
      'Concealed four-button horn closure along center placket',
      'Unlined interior celebrating artisanal double-face construction',
      'Back vent slit for effortless stride and natural drape',
    ],
    specs: [
      { label: 'Style code', value: 'ZA-CC-0725' },
      { label: 'Fabric', value: '100% Mongolian cashmere (double-faced)' },
      { label: 'Lining', value: 'Unlined, hand-finished seams' },
      { label: 'Fit', value: 'Relaxed cocoon silhouette' },
      { label: 'Length', value: 'Mid-calf, 112 cm (size S)' },
      { label: 'Shoulder', value: 'Dropped raglan' },
      { label: 'Closure', value: 'Concealed four-button horn' },
      { label: 'Pockets', value: 'Two deep welt pockets' },
      { label: 'Made in', value: 'Milan, Italy (hand-stitched)' },
    ],
    careNotes: [
      'Dry clean only.',
      'Store on a wide, padded hanger.',
      'Brush gently with the grain after wear.',
      'Do not wring, tumble dry or iron directly.',
    ],
    deliveryNotes: [
      'Complimentary express delivery on every order.',
      'Easy 30-day returns and exchanges.',
      'Dispatched within 24 hours in a protective garment bag.',
    ],
    related: [
      { id: 'p8', brand: 'ZYLO WARDROBE', name: 'Pleated Wool Trousers', price: 18499, originalPrice: 22999, placeholderColor: '#8C8782', rating: 4.7, reviewCount: 41 },
      { id: 'p9', brand: 'ZYLO FOOTWEAR', name: 'Architectural Boots', price: 34999, placeholderColor: '#4A4643', rating: 4.8, reviewCount: 27 },
    ],
    similar: [
      { id: 'p10', brand: 'ZYLO ATELIER', name: 'Belted Wool Wrap Coat', price: 48999, originalPrice: 62999, placeholderColor: '#B8A58F', rating: 4.7, reviewCount: 63 },
      { id: 'p11', brand: 'ZYLO WARDROBE', name: 'Boxy Cashmere Blazer', price: 42499, originalPrice: 52999, placeholderColor: '#CFC8BE', rating: 4.6, reviewCount: 38 },
      { id: 'p12', brand: 'ZYLO ATELIER', name: 'Longline Camel Overcoat', price: 61999, placeholderColor: '#C4A98A', rating: 4.9, reviewCount: 112 },
      { id: 'p13', brand: 'ZYLO OUTDOOR', name: 'Funnel-Neck Wool Parka', price: 39999, originalPrice: 49999, placeholderColor: '#8C8782', rating: 4.5, reviewCount: 29 },
    ],
  },
  p8: {
    ...BLANK,
    id: 'p8',
    brand: 'ZYLO WARDROBE',
    name: 'Pleated Wool Trousers',
    price: 18499,
    originalPrice: 22999,
    images: [''],
    placeholderColor: '#8C8782',
    rating: 4.7,
    reviewCount: 41,
    colors: [{ id: 'slate', name: 'Slate Grey', thumb: '' }],
    sizes: [
      { label: 'S', eu: 'EU 36', inStock: true },
      { label: 'M', eu: 'EU 38', inStock: true },
      { label: 'L', eu: 'EU 40', inStock: false },
    ],
    description: 'High-waisted trousers in a fluid Italian wool with a softly pleated front.',
    highlights: ['Side pockets and hidden hook closure', 'Cropped at the ankle'],
  },
  p9: {
    ...BLANK,
    id: 'p9',
    brand: 'ZYLO FOOTWEAR',
    name: 'Architectural Boots',
    price: 34999,
    images: [''],
    placeholderColor: '#4A4643',
    rating: 4.8,
    reviewCount: 27,
    colors: [{ id: 'black', name: 'Noir', thumb: '' }],
    sizes: [
      { label: '37', inStock: true },
      { label: '38', inStock: true },
      { label: '39', inStock: true },
    ],
    description: 'Sculpted heel, polished calfskin and a clean ankle line.',
    highlights: ['Leather-lined interior', 'Hand-finished in Milan'],
  },
};

/* -------------------------------------------------------------------------- */
/*  5. UI                                                                      */
/* -------------------------------------------------------------------------- */
const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const GOLD_STAR = '#E8A317';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#6F6A64';
const LINE = '#EDE7DA';
const PLACEHOLDER = '#D9D2C5';
const GREEN = '#1B7F4B';
const GREEN_TINT = '#DDF3E6';
const RED = '#C2410C';
const RED_TINT = '#FDE6DB';

// Indian digit grouping: 56499 -> 56,499 and 1234567 -> 12,34,567
function groupIndian(n: number): string {
  const value = Number.isFinite(Number(n)) ? Math.abs(Math.round(Number(n))) : 0;
  const s = String(value);
  if (s.length <= 3) {
    return s;
  }
  const head = s.substring(0, s.length - 3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${head},${s.substring(s.length - 3)}`;
}

function formatPrice(amount: number): string {
  return `${CURRENCY_LABEL}${groupIndian(amount)}`;
}

function discountPercent(price: number, original?: number): number {
  return original && original > price ? Math.round(((original - price) / original) * 100) : 0;
}

type ParamList = { ProductDetail: { productId: string } };

// How to open this screen from anywhere in the app:
//   navigation.navigate('ProductDetail', { productId: item.id });
export default function ProductDetailScreen() {
  const route = useRoute<RouteProp<ParamList, 'ProductDetail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const productId = route.params?.productId ?? DEFAULT_ID;

  const { product, loading, error, reload } = useProduct(productId);

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };
  const openProduct = (id: string) => navigation.push('ProductDetail', { productId: id });

  if (loading && !product) {
    return (
      <SafeAreaView style={styles.safe}>
        <TopBar onBack={goBack} />
        <View style={styles.center}>
          <ActivityIndicator color={INK} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.safe}>
        <TopBar onBack={goBack} />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? 'Product not found.'}</Text>
          <Pressable style={styles.retryBtn} onPress={reload}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <ProductContent
      key={product.id}
      product={withDefaults(product)}
      onBack={goBack}
      onOpenProduct={openProduct}
    />
  );
}

/* ------------------------------ Small pieces ------------------------------ */
function TopBar({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.topBar}>
      <Pressable
        onPress={onBack}
        hitSlop={10}
        style={styles.backBtn}
        accessibilityRole="button"
        accessibilityLabel="Go back">
        <Icon name="chevron-left" size={26} color={INK} />
      </Pressable>
      <Text style={styles.topTitle}>PRODUCT DETAIL</Text>
      <View style={styles.topRight}>
        <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel="Share">
          <Icon name="share-2" size={18} color={INK} />
        </Pressable>
        <View style={styles.avatar} />
      </View>
    </View>
  );
}

function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <View style={styles.starsRow} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Ionicons
          key={i}
          name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'}
          size={size}
          color={GOLD_STAR}
          style={styles.star}
        />
      ))}
    </View>
  );
}

function PriceLine({
  price,
  originalPrice,
  small,
}: {
  price: number;
  originalPrice?: number;
  small?: boolean;
}) {
  const off = discountPercent(price, originalPrice);
  return (
    <View style={styles.miniPriceRow}>
      <Text style={small ? styles.miniPrice : styles.miniPriceLg}>{formatPrice(price)}</Text>
      {off > 0 && originalPrice ? (
        <>
          <Text style={styles.miniOld}>{formatPrice(originalPrice)}</Text>
          <Text style={styles.miniOff}>{off}% off</Text>
        </>
      ) : null}
    </View>
  );
}

function ProductCard({
  item,
  width,
  onPress,
}: {
  item: CardProduct;
  width: number;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.card, { width }]} onPress={onPress}>
      <View
        style={[
          styles.cardImage,
          { height: width - 16, backgroundColor: item.placeholderColor ?? PLACEHOLDER },
        ]}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : null}
        <View style={styles.cardPlus}>
          <Icon name="plus" size={14} color={INK} />
        </View>
      </View>
      <Text style={styles.cardBrand}>{item.brand}</Text>
      <Text style={styles.cardName} numberOfLines={2}>
        {item.name}
      </Text>
      {item.rating ? (
        <View style={styles.cardRating}>
          <Ionicons name="star" size={11} color={GOLD_STAR} />
          <Text style={styles.cardRatingText}>
            {item.rating.toFixed(1)}
            {item.reviewCount ? ` (${item.reviewCount})` : ''}
          </Text>
        </View>
      ) : null}
      <PriceLine price={item.price} originalPrice={item.originalPrice} small />
    </Pressable>
  );
}

type ContentProps = {
  product: Product;
  onBack: () => void;
  onOpenProduct: (id: string) => void;
};

function ProductContent({ product, onBack, onOpenProduct }: ContentProps) {
  const { width } = useWindowDimensions();
  const heroWidth = width; // full width
  const heroHeight = Math.round(heroWidth * 1.3); // taller gallery card
  const colorBoxSize = Math.floor((width - 32 - 20) / 3); // 3 equal boxes per row

  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const reviewsY = useRef(0);

  const firstInStock =
    product.sizes.find(s => s.label === 'M' && s.inStock) ??
    product.sizes.find(s => s.inStock);

  const { isLoggedIn, accessToken } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const variants = product.variants ?? [];
  const hasVariant = (size: string, color: string) =>
    variants.length === 0 || variants.some(v => v.size === size && v.color === color);

  const startSize = firstInStock?.label ?? '';
  const [sizeLabel, setSizeLabel] = useState(startSize);
  const [colorId, setColorId] = useState(
    product.colors.find(c => hasVariant(startSize, c.id))?.id ?? product.colors[0]?.id ?? '',
  );
  const [adding, setAdding] = useState(false);
  const [bagMsg, setBagMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Picking a size or colour that does not exist together moves the other one along.
  const pickSize = (label: string) => {
    setSizeLabel(label);
    setBagMsg(null);
    if (!hasVariant(label, colorId)) {
      const c = product.colors.find(x => hasVariant(label, x.id));
      if (c) setColorId(c.id);
    }
  };
  const pickColor = (id: string) => {
    setColorId(id);
    setBagMsg(null);
    if (!hasVariant(sizeLabel, id)) {
      const sz = product.sizes.find(x => x.inStock && hasVariant(x.label, id));
      if (sz) setSizeLabel(sz.label);
    }
  };
  const [open, setOpen] = useState<string | null>('details');
  const [pin, setPin] = useState('');
  const [deliveryMsg, setDeliveryMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [liked, setLiked] = useState(false);
  const [page, setPage] = useState(0);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const activeSize = product.sizes.find(s => s.label === sizeLabel);

  // The gallery always shows the product's own photos (colour choice does not change it).
  const pages = product.images.length > 0 ? product.images : [''];
  const heroBg = product.placeholderColor ?? PLACEHOLDER;

  const variant = variants.find(v => v.size === sizeLabel && v.color === colorId);
  const price = variant ? variant.price : product.price;
  const originalPrice = variant ? variant.originalPrice : product.originalPrice;
  const off = discountPercent(price, originalPrice);
  const original = originalPrice ?? price;
  const emi = Math.round(price / 6);
  const allReviews: Review[] = Array.isArray(product.reviews) ? product.reviews : [];
  const reviewsToShow = showAllReviews ? allReviews : allReviews.slice(0, 3);
  const breakdownTotal = product.ratingBreakdown
    ? Object.values(product.ratingBreakdown).reduce((a, b) => a + b, 0)
    : 0;

  const onGalleryEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(Math.round(e.nativeEvent.contentOffset.x / heroWidth));
  };

  const scrollToReviews = () => {
    scrollRef.current?.scrollTo({ y: Math.max(reviewsY.current - 8, 0), animated: true });
  };

  const checkDelivery = () => {
    if (!/^\d{6}$/.test(pin)) {
      setDeliveryMsg({ ok: false, text: 'Please enter a valid 6-digit PIN code.' });
      return;
    }
    // TODO: replace with the real delivery-estimate API call.
    setDeliveryMsg({
      ok: true,
      text: 'Express delivery is available. Estimated arrival in 2–4 working days.',
    });
  };

  const addToBag = async () => {
    if (!product.fromApi) {
      setBagMsg({ ok: false, text: 'This is a sample product and cannot be added yet.' });
      return;
    }
    if (!isLoggedIn || !accessToken) {
      setBagMsg({ ok: false, text: 'Please sign in to add items to your bag.' });
      return;
    }
    if (product.sizes.length > 0 && !sizeLabel) {
      setBagMsg({ ok: false, text: 'Please select a size.' });
      return;
    }
    if (product.colors.length > 0 && !colorId) {
      setBagMsg({ ok: false, text: 'Please select a colour.' });
      return;
    }
    if (!hasVariant(sizeLabel, colorId)) {
      setBagMsg({ ok: false, text: 'This size and colour are not available together.' });
      return;
    }
    setAdding(true);
    setBagMsg(null);
    try {
      await addToCart({ productId: product.id, size: sizeLabel, color: colorId, quantity: 1 }, accessToken);
      setBagMsg({ ok: true, text: 'Added to your bag.' });
    } catch (e) {
      const expired = e instanceof ApiError && e.status === 401;
      setBagMsg({
        ok: false,
        text: expired
          ? 'Your session has expired. Please sign in again.'
          : e instanceof Error
            ? e.message
            : 'Could not add to bag.',
      });
    } finally {
      setAdding(false);
    }
  };

  const sections = [
    { key: 'details', title: 'PRODUCT DETAILS' },
    { key: 'fit', title: 'SIZE & FIT' },
    { key: 'care', title: 'FABRIC & CARE' },
    { key: 'delivery', title: 'DELIVERY & RETURNS' },
  ];

  const renderSection = (key: string) => {
    if (key === 'details') {
      return (
        <>
          {product.description ? <Text style={styles.accText}>{product.description}</Text> : null}
          {product.highlights.length > 0 ? (
            <Text style={styles.accSub}>Highlights</Text>
          ) : null}
          {product.highlights.map(h => (
            <View key={h} style={styles.bulletRow}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.bulletText}>{h}</Text>
            </View>
          ))}
          {product.specs.length > 0 ? <Text style={styles.accSub}>Specifications</Text> : null}
          {product.specs.map((r, i) => (
            <View key={r.label} style={[styles.specRow, i === 0 && styles.specRowFirst]}>
              <Text style={styles.specLabel}>{r.label}</Text>
              <Text style={styles.specValue}>{r.value}</Text>
            </View>
          ))}
        </>
      );
    }
    if (key === 'fit') {
      return (
        <>
          {product.modelNote ? <Text style={styles.accText}>{product.modelNote}</Text> : null}
          {product.sizeChart.length > 0 ? (
            <View style={styles.chart}>
              <View style={[styles.chartRow, styles.chartHead]}>
                {['Size', 'Chest', 'Waist', 'Length'].map(h => (
                  <Text key={h} style={styles.chartHeadText}>
                    {h}
                  </Text>
                ))}
              </View>
              {product.sizeChart.map(r => (
                <View
                  key={r.size}
                  style={[styles.chartRow, r.size === sizeLabel && styles.chartRowActive]}>
                  <Text style={[styles.chartCell, styles.chartSize]}>{r.size}</Text>
                  <Text style={styles.chartCell}>{r.chest}</Text>
                  <Text style={styles.chartCell}>{r.waist}</Text>
                  <Text style={styles.chartCell}>{r.length}</Text>
                </View>
              ))}
              <Text style={styles.chartNote}>All measurements are in cm (garment size).</Text>
            </View>
          ) : (
            <Text style={styles.accText}>Size chart coming soon.</Text>
          )}
        </>
      );
    }
    const lines = key === 'care' ? product.careNotes : product.deliveryNotes;
    if (lines.length === 0) {
      return <Text style={styles.accText}>Details coming soon.</Text>;
    }
    return lines.map(t => (
      <View key={t} style={styles.bulletRow}>
        <Text style={styles.bullet}>•</Text>
        <Text style={styles.bulletText}>{t}</Text>
      </View>
    ));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <TopBar onBack={onBack} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}>
        {/* Photo gallery */}
        <View style={[styles.hero, { height: heroHeight, backgroundColor: heroBg }]}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onGalleryEnd}>
            {pages.map((uri, i) => (
              <View key={i} style={{ width: heroWidth, height: heroHeight }}>
                {uri ? (
                  <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : null}
              </View>
            ))}
          </ScrollView>

          {product.badge ? (
            <View style={styles.editionBadge} pointerEvents="none">
              <Ionicons name="star" size={9} color={INK} />
              <Text style={styles.editionText}>{product.badge}</Text>
            </View>
          ) : null}

          <Pressable
            style={styles.heroHeart}
            onPress={() => setLiked(!liked)}
            accessibilityRole="button"
            accessibilityLabel={liked ? 'Remove from wishlist' : 'Add to wishlist'}>
            <Ionicons name={liked ? 'heart' : 'heart-outline'} size={17} color={liked ? RED : INK} />
          </Pressable>

          {pages.length > 1 ? (
            <>
              <View style={styles.dots} pointerEvents="none">
                {pages.map((_, i) => (
                  <View key={i} style={[styles.dotItem, i === page && styles.dotActive]} />
                ))}
              </View>
              <View style={styles.counter} pointerEvents="none">
                <Text style={styles.counterText}>
                  {page + 1} / {pages.length}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        {/* Title block */}
        <View style={styles.block}>
          <View style={styles.brandRow}>
            {/* <Text style={styles.brand}>{product.brand}</Text> */}
            {/* {product.collectionTag ? (
              <View style={styles.tagPill}>
                <Text style={styles.tagText}>{product.collectionTag}</Text>
              </View>
            ) : null} */}
          </View>
          <Text style={styles.name}>{product.name}</Text>
          {product.rating ? (
            <Pressable
              style={styles.ratingRow}
              onPress={scrollToReviews}
              accessibilityRole="button"
              accessibilityLabel="Read all reviews">
              <Stars value={product.rating} size={14} />
              <Text style={styles.ratingNum}>{product.rating.toFixed(1)}</Text>
              {product.reviewCount ? (
                <Text style={styles.reviews}>({product.reviewCount} reviews)</Text>
              ) : null}
              <Text style={styles.readAll}>Read all</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Price card */}
        <View style={styles.priceCard}>
          <View style={styles.priceRow}>
            <Text style={styles.priceBig}>{formatPrice(price)}</Text>
            {off > 0 ? (
              <>
                <Text style={styles.priceOld}>{formatPrice(original)}</Text>
                <View style={styles.offPill}>
                  <Text style={styles.offText}>{off}% OFF</Text>
                </View>
              </>
            ) : null}
          </View>
          {off > 0 ? (
            <Text style={styles.saveText}>You save {formatPrice(original - price)}</Text>
          ) : null}
          <Text style={styles.taxes}>Inclusive of all taxes</Text>
          <View style={styles.installRow}>
            <Icon name="credit-card" size={14} color={INK} />
            <Text style={styles.installText}>
              No-cost EMI from <Text style={styles.installBold}>{formatPrice(emi)}/month</Text>
            </Text>
          </View>
        </View>

        {/* Colour: equal-size photo boxes (3 per row) */}
        {product.colors.length > 0 ? (
          <View style={styles.block}>
            <Text style={styles.label}>Colour</Text>
            <View style={styles.colorGrid}>
              {product.colors.map((c, i) => {
                const active = c.id === colorId;
                const thumb = c.thumb;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => pickColor(c.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Colour ${c.name}`}
                    style={[
                      styles.colorBox,
                      {
                        width: colorBoxSize,
                        height: Math.round(colorBoxSize * 1.25),
                        marginRight: i % 3 === 2 ? 0 : 10,
                        backgroundColor: c.hex ?? PLACEHOLDER,
                      },
                      active && styles.colorBoxActive,
                    ]}>
                    {thumb ? (
                      <Image
                        source={{ uri: thumb }}
                        style={StyleSheet.absoluteFill}
                        resizeMode="cover"
                      />
                    ) : c.hex ? null : (
                      <View style={styles.colorEmpty}>
                        <Icon name="image" size={22} color={MUTED} />
                      </View>
                    )}
                    {active ? (
                      <View style={styles.colorCheck}>
                        <Icon name="check" size={11} color={WHITE} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Size */}
        {product.sizes.length > 0 ? (
          <View style={styles.block}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                Size:{' '}
                <Text style={styles.labelValue}>
                  {activeSize
                    ? `${activeSize.label}${activeSize.eu ? ` (${activeSize.eu})` : ''}`
                    : 'Select'}
                </Text>
              </Text>
              <Pressable style={styles.guideRow} hitSlop={8} onPress={() => setOpen('fit')}>
                <Icon name="maximize-2" size={11} color={INK} />
                <Text style={styles.guide}>Size & Fit Guide</Text>
              </Pressable>
            </View>
            {product.lowStock ? (
              <View style={styles.lowStockPill}>
                <View style={styles.stockDot} />
                <Text style={styles.lowStock}>Low stock. Only a few pieces left</Text>
              </View>
            ) : null}
            <View style={styles.sizeRow}>
              {product.sizes.map(s => {
                const active = s.label === sizeLabel;
                return (
                  <Pressable
                    key={s.label}
                    disabled={!s.inStock}
                    onPress={() => pickSize(s.label)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled: !s.inStock }}
                    style={[
                      styles.sizeBtn,
                      active && styles.sizeBtnActive,
                      !s.inStock && styles.sizeBtnOff,
                    ]}>
                    <Text
                      style={[
                        styles.sizeText,
                        active && styles.sizeTextActive,
                        !s.inStock && styles.sizeTextOff,
                      ]}>
                      {s.label}
                    </Text>
                    {s.eu ? (
                      <Text style={[styles.sizeSub, active && styles.sizeTextActive]}>{s.eu}</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            {product.modelNote ? <Text style={styles.modelNote}>{product.modelNote}</Text> : null}
          </View>
        ) : null}

        {/* Perks */}
        {product.perks.length > 0 ? (
          <View style={styles.perkRow}>
            {product.perks.map(p => (
              <View key={p.title} style={styles.perk}>
                <Icon name={p.icon} size={18} color={INK} />
                <Text style={styles.perkTitle}>{p.title}</Text>
                <Text style={styles.perkSub}>{p.subtitle}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Expandable sections */}
        {sections.map(s => {
          const isOpen = open === s.key;
          return (
            <View key={s.key} style={styles.accordion}>
              <Pressable
                style={styles.accHeader}
                onPress={() => setOpen(isOpen ? null : s.key)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}>
                <Text style={styles.accTitle}>{s.title}</Text>
                <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={INK} />
              </Pressable>
              {isOpen ? <View style={styles.accBody}>{renderSection(s.key)}</View> : null}
            </View>
          );
        })}

        {/* Delivery check */}
        <View style={styles.delivery}>
          <View style={styles.deliveryTitleRow}>
            <Icon name="map-pin" size={16} color={INK} />
            <Text style={styles.deliveryTitle}>Check Express Delivery</Text>
          </View>
          <Text style={styles.deliveryText}>
            Enter your PIN code to see the estimated delivery to your address.
          </Text>
          <View style={styles.zipRow}>
            <TextInput
              value={pin}
              onChangeText={t => {
                setPin(String(t ?? '').replace(/\D/g, '').substring(0, 6));
                setDeliveryMsg(null);
              }}
              placeholder="e.g. 122001"
              placeholderTextColor={MUTED}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.zipInput}
            />
            <Pressable
              onPress={checkDelivery}
              style={({ pressed }) => [styles.checkBtn, pressed && styles.pressed]}>
              <Text style={styles.checkText}>Check</Text>
            </Pressable>
          </View>
          {deliveryMsg ? (
            <Text style={[styles.deliveryResult, { color: deliveryMsg.ok ? GREEN : RED }]}>
              {deliveryMsg.text}
            </Text>
          ) : null}
        </View>

        {/* Ratings & reviews */}
        <View
          style={styles.reviewsWrap}
          onLayout={(e: LayoutChangeEvent) => {
            reviewsY.current = e.nativeEvent.layout.y;
          }}>
          <View style={styles.lookHeader}>
            <Text style={styles.lookTitle}>Ratings & Reviews</Text>
            {product.reviewCount ? (
              <Text style={styles.small}>{product.reviewCount} REVIEWS</Text>
            ) : null}
          </View>

          {product.rating ? (
            <View style={styles.summary}>
              <View style={styles.summaryLeft}>
                <Text style={styles.summaryNum}>{product.rating.toFixed(1)}</Text>
                <Stars value={product.rating} size={13} />
                <Text style={styles.summarySub}>
                  {product.reviewCount ? `${product.reviewCount} ratings` : 'Rated by customers'}
                </Text>
              </View>
              {product.ratingBreakdown && breakdownTotal > 0 ? (
                <View style={styles.summaryRight}>
                  {[5, 4, 3, 2, 1].map(star => {
                    const count = product.ratingBreakdown?.[star] ?? 0;
                    const pct = (count / breakdownTotal) * 100;
                    return (
                      <View key={star} style={styles.barRow}>
                        <Text style={styles.barLabel}>{star}</Text>
                        <Ionicons name="star" size={10} color={GOLD_STAR} />
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${pct}%` }]} />
                        </View>
                        <Text style={styles.barCount}>{count}</Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </View>
          ) : null}

          {reviewsToShow.map(r => (
            <View key={r.id} style={styles.review}>
              <View style={styles.reviewTop}>
                <View style={styles.reviewAvatar}>
                  <Text style={styles.reviewInitial}>{r.author.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.reviewWho}>
                  <Text style={styles.reviewAuthor}>{r.author}</Text>
                  {r.verified ? (
                    <View style={styles.verifiedRow}>
                      <Icon name="check-circle" size={11} color={GREEN} />
                      <Text style={styles.verified}>Verified purchase</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.reviewDate}>{r.date}</Text>
              </View>
              <View style={styles.reviewStarsRow}>
                <Stars value={r.rating} size={12} />
                {r.title ? <Text style={styles.reviewTitle}>{r.title}</Text> : null}
              </View>
              <Text style={styles.reviewBody}>{r.body}</Text>
              {r.sizePurchased || r.colorName ? (
                <Text style={styles.reviewMeta}>
                  {[r.sizePurchased ? `Size ${r.sizePurchased}` : '', r.colorName ?? '']
                    .filter(Boolean)
                    .join('  ·  ')}
                </Text>
              ) : null}
            </View>
          ))}

          {allReviews.length === 0 ? (
            <Text style={styles.noReviews}>No reviews yet. Be the first to review this piece.</Text>
          ) : null}

          <View style={styles.reviewActions}>
            {allReviews.length > 3 ? (
              <Pressable
                style={styles.outlineBtn}
                onPress={() => setShowAllReviews(!showAllReviews)}>
                <Text style={styles.outlineText}>
                  {showAllReviews ? 'Show fewer reviews' : 'Show more reviews'}
                </Text>
              </Pressable>
            ) : null}
            {/* TODO: open the "write a review" screen */}
            <Pressable style={styles.outlineBtn}>
              <Icon name="edit-3" size={13} color={INK} />
              <Text style={[styles.outlineText, styles.outlineTextGap]}>Write a review</Text>
            </Pressable>
          </View>
        </View>

        {/* Complete the look */}
        {product.related.length > 0 ? (
          <>
            <View style={styles.lookHeader}>
              <Text style={styles.lookTitle}>Complete The Look</Text>
              <Text style={styles.small}>STYLIST CURATED</Text>
            </View>
            <FlatList
              data={product.related}
              keyExtractor={i => i.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.lookList}
              renderItem={({ item }) => (
                <ProductCard item={item} width={160} onPress={() => onOpenProduct(item.id)} />
              )}
            />
          </>
        ) : null}

        {/* Similar products */}
        {product.similar.length > 0 ? (
          <>
            <View style={styles.lookHeader}>
              <Text style={styles.lookTitle}>Similar Products</Text>
              <Text style={styles.small}>YOU MAY ALSO LIKE</Text>
            </View>
            <FlatList
              data={product.similar}
              keyExtractor={i => i.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.lookList}
              renderItem={({ item }) => (
                <ProductCard item={item} width={160} onPress={() => onOpenProduct(item.id)} />
              )}
            />
          </>
        ) : null}
      </ScrollView>

      {bagMsg ? (
        <View style={[styles.msgBar, { backgroundColor: bagMsg.ok ? GREEN_TINT : RED_TINT }]}>
          <Text style={[styles.msgText, { color: bagMsg.ok ? GREEN : RED }]}>{bagMsg.text}</Text>
          {bagMsg.ok || !isLoggedIn ? (
            <Pressable
              hitSlop={8}
              onPress={() => nav.navigate('Tabs', { screen: bagMsg.ok ? 'Cart' : 'Account' })}>
              <Text style={styles.msgLink}>{bagMsg.ok ? 'View Bag' : 'Sign In'}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Sticky action bar. TODO: connect BUY NOW to checkout. */}
      <View style={styles.actionBar}>
        <Pressable
          style={styles.saveBtn}
          onPress={() => setLiked(!liked)}
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Remove from wishlist' : 'Add to wishlist'}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={20} color={liked ? RED : INK} />
        </Pressable>
        <Pressable
          disabled={adding}
          onPress={addToBag}
          style={({ pressed }) => [styles.addBtn, (pressed || adding) && styles.pressed]}>
          <Text style={styles.addText}>{adding ? 'ADDING…' : 'ADD TO BAG'}</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.buyBtn, pressed && styles.pressed]}>
          <Text style={styles.buyText}>BUY NOW • {formatPrice(price)}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { paddingBottom: 28 },
  pressed: { opacity: 0.7 },
  small: { fontSize: 9, letterSpacing: 1.2, color: MUTED },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontSize: 12, color: INK, textAlign: 'center' },
  retryBtn: {
    marginTop: 14,
    backgroundColor: INK,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  retryText: { fontSize: 11, fontWeight: '700', color: WHITE },

  /* Top bar */
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backBtn: { width: 44 },
  topTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.8, color: INK },
  topRight: { flexDirection: 'row', alignItems: 'center', width: 44, justifyContent: 'flex-end' },
  avatar: { width: 22, height: 22, borderRadius: 11, backgroundColor: INK, marginLeft: 10 },

  /* Gallery */
  hero: {
    width: '100%',
    overflow: 'hidden',
  },
  editionBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  editionText: { fontSize: 8, fontWeight: '800', letterSpacing: 1, color: INK, marginLeft: 4 },
  heroHeart: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 7,
  },
  dotItem: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.6)',
    marginRight: 4,
  },
  dotActive: { width: 14, backgroundColor: WHITE },
  counter: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  counterText: { fontSize: 9, color: WHITE },

  /* Title */
  block: { paddingHorizontal: 16, marginTop: 16 },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 10, letterSpacing: 1.5, color: MUTED },
  tagPill: {
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  tagText: { fontSize: 9, fontWeight: '800', color: INK },
  name: { fontSize: 21, fontWeight: '800', color: INK, marginTop: 8, lineHeight: 27 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' },
  starsRow: { flexDirection: 'row', alignItems: 'center' },
  star: { marginRight: 1 },
  ratingNum: { fontSize: 12, fontWeight: '800', color: INK, marginLeft: 6 },
  reviews: { fontSize: 11, color: MUTED, marginLeft: 5 },
  readAll: {
    fontSize: 11,
    fontWeight: '700',
    color: INK,
    marginLeft: 8,
    textDecorationLine: 'underline',
  },

  /* Price */
  priceCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 14,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  priceBig: { fontSize: 22, fontWeight: '800', color: INK },
  priceOld: {
    fontSize: 12,
    color: MUTED,
    marginLeft: 8,
    textDecorationLine: 'line-through',
  },
  offPill: {
    backgroundColor: GREEN_TINT,
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 7,
    marginLeft: 8,
  },
  offText: { fontSize: 10, fontWeight: '800', color: GREEN },
  saveText: { fontSize: 11, fontWeight: '700', color: GREEN, marginTop: 5 },
  taxes: { fontSize: 9, letterSpacing: 0.6, color: MUTED, marginTop: 3 },
  installRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: BG,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  installText: { fontSize: 11, color: INK, marginLeft: 7 },
  installBold: { fontWeight: '800' },

  /* Colour */
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 12, color: INK },
  labelValue: { fontWeight: '800' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  colorBox: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    marginBottom: 10,
  },
  colorBoxActive: { borderColor: INK },
  colorEmpty: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Size */
  guideRow: { flexDirection: 'row', alignItems: 'center' },
  guide: {
    fontSize: 10,
    fontWeight: '700',
    color: INK,
    textDecorationLine: 'underline',
    marginLeft: 4,
  },
  lowStockPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: RED_TINT,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 9,
    marginTop: 8,
  },
  stockDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: RED, marginRight: 5 },
  lowStock: { fontSize: 10, fontWeight: '700', color: RED },
  sizeRow: { flexDirection: 'row', marginTop: 12 },
  sizeBtn: {
    flex: 1,
    height: 46,
    marginRight: 8,
    borderRadius: 10,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeBtnActive: { backgroundColor: INK },
  sizeBtnOff: { backgroundColor: LINE },
  sizeText: { fontSize: 12, fontWeight: '800', color: INK },
  sizeSub: { fontSize: 8, color: MUTED, marginTop: 2 },
  sizeTextActive: { color: WHITE },
  sizeTextOff: { color: MUTED, textDecorationLine: 'line-through' },
  modelNote: { fontSize: 10, lineHeight: 15, color: MUTED, marginTop: 10 },

  /* Perks */
  perkRow: { flexDirection: 'row', paddingHorizontal: 16, marginTop: 16 },
  perk: {
    flex: 1,
    backgroundColor: WHITE,
    borderRadius: 12,
    padding: 10,
    marginRight: 8,
  },
  perkTitle: { fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: INK, marginTop: 6 },
  perkSub: { fontSize: 9, color: MUTED, marginTop: 2 },

  /* Accordions */
  accordion: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: WHITE,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  accHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
  },
  accTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2, color: INK },
  accBody: { paddingBottom: 14 },
  accText: { fontSize: 12, lineHeight: 18, color: INK, opacity: 0.85 },
  accSub: { fontSize: 11, fontWeight: '800', color: INK, marginTop: 14 },
  bulletRow: { flexDirection: 'row', marginTop: 8 },
  bullet: { fontSize: 12, color: GOLD_STAR, marginRight: 8 },
  bulletText: { flex: 1, fontSize: 11, lineHeight: 17, color: INK, opacity: 0.85 },

  specRow: {
    flexDirection: 'row',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
  },
  specRowFirst: { marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: LINE },
  specLabel: { width: '34%', fontSize: 10, color: MUTED },
  specValue: { flex: 1, fontSize: 11, fontWeight: '600', color: INK, lineHeight: 16 },

  chart: { marginTop: 12, borderRadius: 10, overflow: 'hidden', backgroundColor: BG },
  chartRow: { flexDirection: 'row', paddingVertical: 9, paddingHorizontal: 8 },
  chartHead: { backgroundColor: INK },
  chartHeadText: { flex: 1, fontSize: 10, fontWeight: '800', color: WHITE, textAlign: 'center' },
  chartRowActive: { backgroundColor: GOLD },
  chartCell: { flex: 1, fontSize: 11, color: INK, textAlign: 'center' },
  chartSize: { fontWeight: '800' },
  chartNote: { fontSize: 9, color: MUTED, padding: 8 },

  /* Delivery */
  delivery: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 14,
  },
  deliveryTitleRow: { flexDirection: 'row', alignItems: 'center' },
  deliveryTitle: { fontSize: 12, fontWeight: '800', color: INK, marginLeft: 7 },
  deliveryText: { fontSize: 10, color: MUTED, marginTop: 6, lineHeight: 15 },
  zipRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  zipInput: {
    flex: 1,
    backgroundColor: BG,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    fontSize: 11,
    color: INK,
  },
  checkBtn: {
    backgroundColor: INK,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    marginLeft: 8,
  },
  checkText: { fontSize: 11, fontWeight: '700', color: WHITE },
  deliveryResult: { fontSize: 10, fontWeight: '600', marginTop: 10, lineHeight: 15 },

  /* Reviews */
  reviewsWrap: { marginTop: 6 },
  summary: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  summaryLeft: { alignItems: 'center', paddingRight: 16 },
  summaryNum: { fontSize: 32, fontWeight: '800', color: INK, lineHeight: 38 },
  summarySub: { fontSize: 10, color: MUTED, marginTop: 5 },
  summaryRight: { flex: 1 },
  barRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 3 },
  barLabel: { width: 10, fontSize: 10, color: INK, marginRight: 3 },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: LINE,
    marginHorizontal: 7,
    overflow: 'hidden',
  },
  barFill: { height: 6, borderRadius: 3, backgroundColor: GOLD_STAR },
  barCount: { width: 22, fontSize: 10, color: MUTED, textAlign: 'right' },

  review: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 14,
  },
  reviewTop: { flexDirection: 'row', alignItems: 'center' },
  reviewAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewInitial: { fontSize: 13, fontWeight: '800', color: INK },
  reviewWho: { flex: 1, marginLeft: 10 },
  reviewAuthor: { fontSize: 12, fontWeight: '800', color: INK },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  verified: { fontSize: 9, color: GREEN, fontWeight: '600', marginLeft: 3 },
  reviewDate: { fontSize: 9, color: MUTED },
  reviewStarsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 10 },
  reviewTitle: { fontSize: 12, fontWeight: '800', color: INK, marginLeft: 8 },
  reviewBody: { fontSize: 11, lineHeight: 17, color: INK, opacity: 0.85, marginTop: 6 },
  reviewMeta: { fontSize: 10, color: MUTED, marginTop: 8 },
  noReviews: { fontSize: 11, color: MUTED, paddingHorizontal: 16, marginTop: 12 },
  reviewActions: { paddingHorizontal: 16, marginTop: 10 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: INK,
    marginTop: 8,
  },
  outlineText: { fontSize: 11, fontWeight: '800', color: INK },
  outlineTextGap: { marginLeft: 7 },

  /* Product lists */
  lookHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 22,
  },
  lookTitle: { fontSize: 16, fontWeight: '800', color: INK },
  lookList: { paddingHorizontal: 16, paddingTop: 12 },
  card: {
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 8,
    marginRight: 12,
  },
  cardImage: { borderRadius: 10, overflow: 'hidden' },
  cardPlus: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBrand: { fontSize: 8, letterSpacing: 1, color: MUTED, marginTop: 8 },
  cardName: { fontSize: 12, fontWeight: '800', color: INK, marginTop: 3, lineHeight: 16 },
  cardRating: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  cardRatingText: { fontSize: 10, color: INK, marginLeft: 3 },

  miniPriceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 5 },
  miniPrice: { fontSize: 12, fontWeight: '800', color: INK },
  miniPriceLg: { fontSize: 13, fontWeight: '800', color: INK },
  miniOld: { fontSize: 10, color: MUTED, marginLeft: 6, textDecorationLine: 'line-through' },
  miniOff: { fontSize: 10, fontWeight: '800', color: GREEN, marginLeft: 6 },

  /* Add-to-bag message */
  msgBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  msgText: { flex: 1, fontSize: 11, fontWeight: '700' },
  msgLink: { fontSize: 11, fontWeight: '800', color: INK, textDecorationLine: 'underline', marginLeft: 12 },

  /* Action bar */
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E4DDD5',
  },
  saveBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flex: 1,
    height: 44,
    marginLeft: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2, color: INK },
  buyBtn: {
    flex: 1.5,
    height: 44,
    marginLeft: 8,
    borderRadius: 14,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyText: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: WHITE },
});