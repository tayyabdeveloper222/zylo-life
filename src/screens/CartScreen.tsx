import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp, useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/RootStack';
import { useCart } from '../cart/CartContext';
import Icon from '../components/Icon';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import {
  clearCart as clearCartApi,
  countCartItems,
  deleteCartItem,
  getCart,
  updateCartItem,
} from '../api/cartApi';
import { ApiProduct, fetchShopProducts } from '../api/shopApi';

const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const GOLD_DARK = '#B8801F';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

const PRODUCT_IMG = require('../../assets/images/product.png');
const THUMB_W = 78;
const THUMB_H = 96;

const FREE_EXPRESS_AT = 1000; // TODO: from the API / settings
const RESERVE_SECONDS = 15 * 60;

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

/* ------------------------------------------------------------------ */
/* Cart data: rows from /cart/getCart joined with the product list      */
/* ------------------------------------------------------------------ */

type CartLine = {
  id: string; // the cart row id (used by update / delete)
  productId: string;
  name: string;
  image?: string;
  size: string;
  color: string; // e.g. "#000000"
  qty: number;
  price: number; // unit price of this size + colour
};

const NO_IMAGE_TINT = '#E4DDD0';
let catalogueCache: ApiProduct[] | null = null; // the product list, loaded once

// The server may answer with the list itself or wrap it; accept both.
function rowsOf(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key of ['items', 'cart', 'cartItems', 'products', 'data']) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  return [];
}

function numberOf(data: any): number | null {
  if (typeof data === 'number') return data;
  if (typeof data === 'string' && data.trim() !== '' && !isNaN(Number(data))) return Number(data);
  if (data && typeof data === 'object') {
    for (const key of ['count', 'total', 'totalItems', 'cartCount', 'items']) {
      if (typeof data[key] === 'number') return data[key];
    }
  }
  return null;
}

// "M-#FF0000" -> size "M", colour "#FF0000"
function parseVariantKey(key: string) {
  const cut = key.lastIndexOf('-#');
  return {
    size: (cut > 0 ? key.slice(0, cut) : key.split('-')[0]).trim(),
    color: cut > 0 ? key.slice(cut + 1) : key.split('-').slice(1).join('-'),
  };
}

const firstUsableImage = (p?: ApiProduct): string | undefined =>
  (p?.images ?? [])
    .map(i => i.url)
    .find(u => u && !/\.svg(\?|$)/i.test(u));

function toLines(rows: any[], catalogue: ApiProduct[]): CartLine[] {
  return rows.map(r => {
    const joined = r.product_id && typeof r.product_id === 'object' ? r.product_id : r.product;
    const productId = String(
      (joined && (joined._id ?? joined.id)) ?? r.product_id ?? r.productId ?? '',
    );
    const prod = catalogue.find(p => p._id === productId);
    const size = String(r.size ?? '');
    const color = String(r.color ?? '');
    const match = Object.entries(prod?.variant_prices ?? {})
      .map(([k, v]) => ({ ...parseVariantKey(k), v }))
      .find(x => x.size === size && x.color.toLowerCase() === color.toLowerCase());
    const image = firstUsableImage(prod) ?? firstUsableImage(joined);
    return {
      id: String(r.id ?? r._id ?? r.cart_id ?? r.cartId ?? r.cart_item_id ?? r.cartItemId ?? ''),
      productId,
      name: prod?.name ?? joined?.name ?? r.name ?? 'Product',
      image: image ? encodeURI(image) : undefined,
      size,
      color,
      qty: Number(r.quantity ?? r.qty ?? 1) || 1,
      price: Number(
        match?.v.selling_price ?? r.price ?? joined?.selling_price ?? prod?.selling_price ?? 0,
      ),
    };
  });
}

export default function CartScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  // The voucher stays local for now (it has its own API folder in Postman).
  const { discountPct, applyVoucher: applyCode } = useCart();
  const { isLoggedIn, accessToken } = useAuth();

  const [items, setItems] = useState<CartLine[]>([]);
  const [serverCount, setServerCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!accessToken) {
        return;
      }
      if (!silent) setLoading(true);
      setLoadError(null);
      try {
        const [cart, counted] = await Promise.all([
          getCart(accessToken),
          countCartItems(accessToken).catch(() => null),
        ]);
        const rows = rowsOf(cart);
        if (__DEV__) console.log('getCart first row:', JSON.stringify(rows[0]));
        // Reload the product list only when a product in the bag is not in it yet.
        const known = (list: ApiProduct[] | null) =>
          !!list &&
          rows.every(r => {
            const id = String(
              (r.product_id && typeof r.product_id === 'object'
                ? r.product_id._id ?? r.product_id.id
                : r.product_id ?? r.productId) ?? '',
            );
            return list.some(p => p._id === id);
          });
        if (!known(catalogueCache)) {
          catalogueCache = await fetchShopProducts().catch(() => catalogueCache);
        }
        setItems(toLines(rows, catalogueCache ?? []));
        setServerCount(numberOf(counted));
        loadedRef.current = true;
        setLoaded(true);
      } catch (e) {
        setLoadError(
          e instanceof ApiError && e.status === 401
            ? 'Your session has expired. Please sign in again.'
            : e instanceof Error
              ? e.message
              : 'Could not load your bag.',
        );
      } finally {
        setLoading(false);
      }
    },
    [accessToken],
  );

  // Refresh every time this tab comes into view (e.g. after adding from a product page).
  useFocusEffect(
    useCallback(() => {
      load(loadedRef.current);
    }, [load]),
  );

  const run = async (id: string, job: () => Promise<unknown>) => {
    setBusyId(id);
    setNotice(null);
    try {
      await job();
      await load(true);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusyId(null);
    }
  };

  const changeQty = (item: CartLine, delta: number) => {
    const next = item.qty + delta;
    if (next < 1 || !accessToken) return;
    run(item.id, () => updateCartItem(item.id, next, accessToken));
  };
  const removeItem = (item: CartLine) => {
    if (!accessToken) return;
    run(item.id, () => deleteCartItem(item.id, accessToken));
  };
  const clearAll = () => {
    if (!accessToken) return;
    run('all', () => clearCartApi(accessToken));
  };

  const itemQty = items.reduce((n, i) => n + i.qty, 0);
  const count = serverCount ?? itemQty;
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const discount = Math.round(((subtotal * discountPct) / 100) * 100) / 100;
  const total = subtotal - discount;
  const [voucher, setVoucher] = useState('');
  const [voucherMsg, setVoucherMsg] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RESERVE_SECONDS);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const remaining = Math.max(0, FREE_EXPRESS_AT - total);
  const progress = Math.min(1, total / FREE_EXPRESS_AT);

  const applyVoucher = () => {
    const result = applyCode(voucher);
    setVoucherMsg(result.message);
  };

  const checkout = () => navigation.navigate('Checkout');
  const goToTab = (screen: string) => navigation.navigate('Tabs', { screen } as never);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.logo}>ZYLO LIFE</Text>
        <View style={styles.topIcons}>
          <Pressable onPress={() => goToTab('Wishlist')} hitSlop={10} style={styles.iconBtn}>
            <Icon name="heart" size={22} color={INK} />
          </Pressable>
          <Pressable onPress={() => goToTab('Cart')} hitSlop={10} style={styles.iconBtn}>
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

      {!isLoggedIn ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Sign in to see your bag</Text>
          <Text style={styles.emptySub}>Your bag is saved to your account.</Text>
          <Pressable style={styles.emptyBtn} onPress={() => goToTab('Account')}>
            <Text style={styles.emptyBtnText}>SIGN IN</Text>
          </Pressable>
        </View>
      ) : loading && !loaded ? (
        <View style={styles.emptyBox}>
          <ActivityIndicator color={INK} />
        </View>
      ) : loadError ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Could not load your bag</Text>
          <Text style={styles.emptySub}>{loadError}</Text>
          <Pressable style={styles.emptyBtn} onPress={() => load()}>
            <Text style={styles.emptyBtnText}>TRY AGAIN</Text>
          </Pressable>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Your bag is empty</Text>
          <Text style={styles.emptySub}>Pieces you add will be reserved here for 15 minutes.</Text>
          <Pressable
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('Tabs', { screen: 'Shop' } as never)}>
            <Text style={styles.emptyBtnText}>EXPLORE THE SHOP</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scroll}>
            {/* Heading */}
            <View style={styles.headRow}>
              <View>
                <Text style={styles.title}>Shopping Bag</Text>
                <Text style={styles.reserved}>
                  {count} {count === 1 ? 'ITEM' : 'ITEMS'} RESERVED{' '}
                  <Text style={styles.timer}>
                    ({mm}:{ss})
                  </Text>
                </Text>
              </View>
              <Pressable onPress={clearAll} hitSlop={8}>
                <Text style={styles.clear}>Clear all</Text>
              </Pressable>
            </View>

            {notice ? <Text style={styles.notice}>{notice}</Text> : null}

            {/* Free shipping progress */}
            <View style={styles.shipCard}>
              <View style={styles.shipRow}>
                <View style={styles.shipLeft}>
                  <Icon name={remaining > 0 ? 'truck' : 'check-circle'} size={15} color={GOLD_DARK} />
                  <Text style={styles.shipText}>
                    {remaining > 0 ? (
                      <>
                        Add <Text style={styles.bold}>{money(remaining)}</Text> for Complimentary Express
                      </>
                    ) : (
                      'You unlocked Complimentary Express'
                    )}
                  </Text>
                </View>
                <Text style={styles.shipPct}>{Math.round(progress * 100)}%</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${progress * 100}%` }]} />
              </View>
            </View>

            {/* Items */}
            {items.map((item, index) => (
              <View key={`${item.id || 'row'}-${index}`} style={[styles.itemCard, busyId === item.id && styles.busy]}>
                <View style={[styles.thumb, { backgroundColor: NO_IMAGE_TINT }]}>
                  <Image
                    source={item.image ? { uri: item.image } : PRODUCT_IMG}
                    style={styles.thumbImg}
                    resizeMode="cover"
                  />

                </View>
                <View style={styles.itemBody}>
                  <View style={styles.itemTop}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Pressable onPress={() => removeItem(item)} hitSlop={8}>
                      <Icon name="x" size={18} color={MUTED} />
                    </Pressable>
                  </View>
                  <View style={styles.variantRow}>
                    {item.color ? <View style={[styles.swatch, { backgroundColor: item.color }]} /> : null}
                    <Text style={styles.variant}>{item.size ? `Size ${item.size}` : ''}</Text>
                  </View>
                  <View style={styles.itemBottom}>
                    <View style={styles.stepper}>
                      <Pressable onPress={() => changeQty(item, -1)} hitSlop={6} style={styles.stepBtn}>
                        <Icon name="minus" size={14} color={INK} />
                      </Pressable>
                      <Text style={styles.qty}>{item.qty}</Text>
                      <Pressable onPress={() => changeQty(item, 1)} hitSlop={6} style={styles.stepBtn}>
                        <Icon name="plus" size={14} color={INK} />
                      </Pressable>
                    </View>
                    <Text style={styles.itemPrice}>{money(item.price * item.qty)}</Text>
                  </View>
                </View>
              </View>
            ))}

            {/* Voucher */}
            <View style={styles.voucher}>
              <Icon name="tag" size={16} color={MUTED} />
              <TextInput
                value={voucher}
                onChangeText={t => {
                  setVoucher(t);
                  setVoucherMsg(null);
                }}
                placeholder="Enter voucher or gift card"
                placeholderTextColor={MUTED}
                autoCapitalize="characters"
                style={styles.voucherInput}
              />
              <Pressable style={styles.applyBtn} onPress={applyVoucher}>
                <Text style={styles.applyText}>Apply</Text>
              </Pressable>
            </View>
            {voucherMsg ? (
              <Text style={[styles.voucherMsg, discountPct === 0 && { color: '#B3261E' }]}>
                {voucherMsg}
              </Text>
            ) : null}

            {/* Summary */}
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Order Summary</Text>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Subtotal</Text>
                <Text style={styles.sumValue}>{money(subtotal)}</Text>
              </View>
              {discount > 0 ? (
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Voucher ({discountPct}%)</Text>
                  <Text style={styles.sumValue}>−{money(discount)}</Text>
                </View>
              ) : null}
              <View style={styles.sumRow}>
                <View style={styles.labelRow}>
                  <Text style={styles.sumLabel}>Estimated Shipping</Text>
                  <View style={styles.infoIcon}>
                    <Icon name="info" size={12} color={MUTED} />
                  </View>
                </View>
                <Text style={[styles.sumValue, styles.bold]}>FREE</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Estimated Tax</Text>
                <Text style={styles.sumValue}>Calculated at step 2</Text>
              </View>
              <View style={styles.sumDivider} />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <View style={styles.totalRight}>
                  <Text style={styles.totalValue}>{money(total)}</Text>
                  <Text style={styles.vat}>Including duties & local VAT</Text>
                </View>
              </View>
            </View>

            {/* Packaging note */}
            <View style={styles.eco}>
              <Icon name="feather" size={18} color={GOLD_DARK} />
              <View style={styles.ecoBody}>
                <Text style={styles.ecoTitle}>Carbon Neutral Packaging</Text>
                <Text style={styles.ecoText}>
                  Recycled silk paper & FSC-certified architectural box included.
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Sticky checkout bar */}
          <View style={styles.bar}>
            <View style={styles.barRow}>
              <View>
                <Text style={styles.barLabel}>TOTAL DUE</Text>
                <Text style={styles.barTotal}>{money(total)}</Text>
              </View>
              <Pressable
                onPress={checkout}
                style={({ pressed }) => [styles.checkoutBtn, pressed && styles.pressed]}>
                <Text style={styles.checkoutText}>Proceed to Checkout</Text>
                <Icon name="arrow-right" size={16} color={WHITE} />
              </Pressable>
            </View>
            <Text style={styles.klarna}>
              Or 4 interest-free payments of{' '}
              <Text style={styles.bold}>{money(total / 4)}</Text> with KLARNA
            </Text>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  bold: { fontWeight: '800', color: INK },
  scroll: { paddingHorizontal: 14, paddingBottom: 16 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  logo: { fontSize: 14, fontWeight: '800', letterSpacing: 3, color: INK },
  topIcons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { marginLeft: 18 },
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

  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800', color: INK },
  reserved: { fontSize: 8, letterSpacing: 0.6, color: MUTED, marginTop: 4 },
  timer: { color: GOLD_DARK, fontWeight: '700' },
  clear: { fontSize: 10, color: MUTED, fontWeight: '600' },

  shipCard: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 12,
    marginBottom: 12,
  },
  shipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shipLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  shipText: { flex: 1, fontSize: 10, color: INK, marginLeft: 8 },
  shipPct: { fontSize: 9, fontWeight: '700', color: MUTED },
  track: { height: 4, borderRadius: 2, backgroundColor: '#E7E2D6', marginTop: 10 },
  fill: { height: 4, borderRadius: 2, backgroundColor: INK },

  itemCard: {
    flexDirection: 'row',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 10,
    marginBottom: 12,
  },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: 8, overflow: 'hidden' },
  thumbImg: { position: 'absolute', top: 0, left: 0, width: THUMB_W, height: THUMB_H },
  itemBody: { flex: 1, marginLeft: 12 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemName: { flex: 1, fontSize: 12, fontWeight: '800', color: INK, paddingRight: 6 },
  variantRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  swatch: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: LINE, marginRight: 6 },
  variant: { fontSize: 9, color: MUTED },
  busy: { opacity: 0.5 },
  notice: { fontSize: 10, color: '#B3261E', marginBottom: 10 },
  itemBottom: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F1E8',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 28,
  },
  stepBtn: { padding: 4 },
  qty: { fontSize: 11, fontWeight: '700', color: INK, minWidth: 22, textAlign: 'center' },
  itemPrice: { fontSize: 12, fontWeight: '800', color: INK },

  voucher: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    paddingLeft: 12,
    paddingRight: 6,
    height: 46,
    marginTop: 4,
  },
  voucherInput: { flex: 1, fontSize: 11, color: INK, paddingVertical: 0, marginLeft: 10 },
  applyBtn: {
    backgroundColor: '#ECE7DC',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  applyText: { fontSize: 10, fontWeight: '700', color: INK },
  voucherMsg: { fontSize: 9, color: '#3E7B4F', marginTop: 6, marginLeft: 4 },

  summary: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 14,
  },
  summaryTitle: { fontSize: 13, fontWeight: '800', color: INK, marginBottom: 12 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  sumLabel: { fontSize: 10, color: MUTED },
  labelRow: { flexDirection: 'row', alignItems: 'center' },
  infoIcon: { marginLeft: 5 },
  sumValue: { fontSize: 10, color: INK },
  sumDivider: { height: StyleSheet.hairlineWidth, backgroundColor: '#D8D0C0', marginVertical: 6 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  totalLabel: { fontSize: 14, fontWeight: '800', color: INK },
  totalRight: { alignItems: 'flex-end' },
  totalValue: { fontSize: 18, fontWeight: '800', color: INK },
  vat: { fontSize: 7, color: MUTED, marginTop: 2 },

  eco: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBF1DC',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  ecoBody: { flex: 1, marginLeft: 10 },
  ecoTitle: { fontSize: 10, fontWeight: '800', color: INK },
  ecoText: { fontSize: 9, lineHeight: 13, color: MUTED, marginTop: 2 },

  bar: {
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
  },
  barRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barLabel: { fontSize: 7, letterSpacing: 1, color: MUTED },
  barTotal: { fontSize: 17, fontWeight: '800', color: INK, marginTop: 2 },
  checkoutBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: INK,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
  },
  checkoutText: { color: WHITE, fontSize: 11, fontWeight: '800', marginRight: 8 },
  klarna: { fontSize: 8, color: MUTED, marginTop: 8, textAlign: 'center' },

  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: INK },
  emptySub: { fontSize: 10, color: MUTED, marginTop: 6 },
  emptyBtn: {
    backgroundColor: INK,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 22,
    marginTop: 18,
  },
  emptyBtnText: { color: WHITE, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
}); 