import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/RootStack';
import Icon from '../components/Icon';
import { useCart } from '../cart/CartContext';

const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const GOLD_DARK = '#B8801F';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

type Stock = 'IN STOCK' | 'LOW' | 'OUT';
type Tag = 'NEW' | 'BEST SELLER' | 'SALE';

// Same tag colours as the Shop page.
const TAG_COLORS: Record<Tag, string> = { NEW: WHITE, 'BEST SELLER': '#F8D9A6', SALE: '#F3C6C0' };

type Item = {
  id: string;
  name: string;
  price: number;
  oldPrice?: number; // present = on sale
  tags: Tag[];
  variant: string; // "Noir Charcoal · Size M"
  stock: Stock;
  stockLeft?: number;
  image?: ImageSourcePropType; // require('...') now, { uri: url } from the API later
  tint: string;
};

// Sample picture until the API gives real ones.
const PRODUCT_IMG = require('../../assets/images/product.png');

const IMAGE_H = 210; // picture height inside the cards
const REC_CARD_W = 150; // width of a "Recommended" card

// TODO: replace with the wishlist API response.
const INITIAL: Item[] = [
  { id: 'p1', image: PRODUCT_IMG, name: 'Cashmere Coat', price: 680, tags: ['NEW'], variant: 'Noir Charcoal · Size M', stock: 'IN STOCK', tint: '#4A4744' },
  { id: 'p2', image: PRODUCT_IMG, name: 'Pleated Trousers', price: 220, oldPrice: 280, tags: ['SALE'], variant: 'Heather Grey · Size 38', stock: 'IN STOCK', tint: '#B9B6B0' },
  { id: 'p3', image: PRODUCT_IMG, name: 'Leather Boots', price: 420, tags: [], variant: 'Black · Size 39', stock: 'LOW', stockLeft: 2, tint: '#CFC8BC' },
  { id: 'p4', image: PRODUCT_IMG, name: 'Silk Drape Dress', price: 360, tags: ['BEST SELLER'], variant: 'Midnight · Size S', stock: 'IN STOCK', tint: '#3D4A6B' },
];

// TODO: replace with the "recommended for you" API response.
const RECOMMENDED: Item[] = [
  { id: 'p5', image: PRODUCT_IMG, name: 'Minimal Leather Loafers', price: 295, tags: [], variant: 'Tan · Size 40', stock: 'IN STOCK', tint: '#CFC8BC' },
  { id: 'p6', image: PRODUCT_IMG, name: 'Structured Wool Blazer', price: 420, tags: ['NEW'], variant: 'Stone · Size M', stock: 'IN STOCK', tint: '#C3C0BA' },
  { id: 'p7', image: PRODUCT_IMG, name: 'Cashmere Crew Sweater', price: 260, tags: ['BEST SELLER'], variant: 'Oat · Size M', stock: 'IN STOCK', tint: '#D3C6B6' },
  { id: 'p8', image: PRODUCT_IMG, name: 'Classic Trench Coat', price: 380, oldPrice: 450, tags: ['SALE'], variant: 'Camel · Size L', stock: 'IN STOCK', tint: '#C9B79C' },
];

// 1234567 -> 12,34,567 (Indian digit grouping)
const money = (n: number) => {
  const s = String(Math.round(n));
  if (s.length <= 3) return `Rs. ${s}`;
  return `Rs. ${s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${s.slice(-3)}`;
};

const offPercent = (price: number, old?: number) =>
  old && old > price ? Math.round(((old - price) / old) * 100) : 0;

type Filter = 'ALL' | 'IN STOCK' | 'ON SALE';
const FILTERS: Filter[] = ['ALL', 'IN STOCK', 'ON SALE'];

export default function WishlistScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { count } = useCart();
  const { width: screenW } = useWindowDimensions();
  // Exact picture widths (card width minus 8px padding and 1px border on each side).
  const gridImgW = Math.ceil((screenW - 24) * 0.485) - 18;
  const recImgW = REC_CARD_W - 18;
  const goToTab = (screen: string) => navigation.navigate('Tabs', { screen } as never);

  const [items, setItems] = useState<Item[]>(INITIAL);
  const [filter, setFilter] = useState<Filter>('ALL');

  const counts: Record<Filter, number> = {
    ALL: items.length,
    'IN STOCK': items.filter(i => i.stock !== 'OUT').length,
    'ON SALE': items.filter(i => i.oldPrice !== undefined).length,
  };

  const visible = useMemo(() => {
    if (filter === 'IN STOCK') return items.filter(i => i.stock !== 'OUT');
    if (filter === 'ON SALE') return items.filter(i => i.oldPrice !== undefined);
    return items;
  }, [items, filter]);

  const addToWishlist = (item: Item) =>
    setItems(list => (list.some(i => i.id === item.id) ? list : [item, ...list]));
  const recommended = RECOMMENDED.filter(r => !items.some(i => i.id === r.id));

  const remove = (id: string) => setItems(list => list.filter(i => i.id !== id));

  const moveToBag = (id: string) => {
    // TODO: add to cart via API, then remove from the wishlist.
    remove(id);
  };

  const openProduct = (id: string) => navigation.navigate('ProductDetail', { productId: id });

  const renderItem = ({ item }: { item: Item }) => (
    <Pressable style={styles.card} onPress={() => openProduct(item.id)}>
      <View style={[styles.imageBox, { backgroundColor: item.tint }]}>
        {item.image ? (
          <Image
            source={item.image}
            style={[styles.image, { width: gridImgW, height: IMAGE_H }]}
            resizeMode="cover"
          />
        ) : null}
        <Pressable style={styles.heart} onPress={() => remove(item.id)} hitSlop={6}>
          <Icon name="heart" size={14} color="#D6334A" />
        </Pressable>
        {/* Tags: upper-left corner (same as the Shop page) */}
        <View style={styles.badges} pointerEvents="none">
          {(item.tags ?? []).filter(t => t !== 'SALE').map(t => (
            <View key={t} style={[styles.badge, { backgroundColor: TAG_COLORS[t] }]}>
              <Text style={styles.badgeText}>{t}</Text>
            </View>
          ))}
          {item.stock === 'LOW' ? (
            <View style={[styles.badge, styles.lowBadge]}>
              <Text style={styles.badgeText}>ONLY {item.stockLeft ?? 1} LEFT</Text>
            </View>
          ) : null}
          {item.stock === 'OUT' ? (
            <View style={[styles.badge, styles.outBadge]}>
              <Text style={[styles.badgeText, styles.outBadgeText]}>SOLD OUT</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.titleRow}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.priceCol}>
          <Text style={styles.price}>{money(item.price)}</Text>
          {item.oldPrice !== undefined ? <Text style={styles.oldPrice}>{money(item.oldPrice)}</Text> : null}
          {offPercent(item.price, item.oldPrice) > 0 ? (
            <Text style={styles.offText}>{offPercent(item.price, item.oldPrice)}% OFF</Text>
          ) : null}
        </View>
      </View>
      <Text style={styles.variant} numberOfLines={1}>
        {item.variant}
      </Text>

      <Pressable
        disabled={item.stock === 'OUT'}
        onPress={() => moveToBag(item.id)}
        style={({ pressed }) => [
          styles.bagBtn,
          item.stock === 'OUT' && styles.bagBtnOff,
          pressed && styles.pressed,
        ]}>
        <Icon name="shopping-bag" size={13} color={INK} />
        <Text style={styles.bagText}>MOVE TO BAG</Text>
      </Pressable>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.logo}>ZYLO LIFE</Text>
        <View style={styles.topIcons}>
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

      <FlatList
        data={visible}
        keyExtractor={i => i.id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.column}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.headRow}>
              <Text style={styles.title}>
                Wishlist <Text style={styles.count}>{items.length} ITEMS</Text>
              </Text>
              {/* TODO: multi-select mode */}
              <Pressable hitSlop={8}>
                <Text style={styles.select}>Select</Text>
              </Pressable>
            </View>

            <View style={styles.pills}>
              {FILTERS.map(f => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.pill, filter === f && styles.pillOn]}>
                  <Text style={[styles.pillText, filter === f && styles.pillTextOn]}>
                    {f} ({counts[f]})
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.emptySub}>Tap the heart on any piece to keep it here.</Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('Tabs', { screen: 'Shop' } as never)}>
              <Text style={styles.emptyBtnText}>EXPLORE THE SHOP</Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={
          <View>
            {recommended.length > 0 ? (
              <View style={styles.recWrap}>
                <View style={styles.recHead}>
                  <Text style={styles.recTitle}>Recommended for you</Text>
                  <Text style={styles.recSub}>BASED ON YOUR SAVES</Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recList}>
                  {recommended.map(item => (
                    <Pressable key={item.id} style={styles.recCard} onPress={() => openProduct(item.id)}>
                      <View style={[styles.recImage, { backgroundColor: item.tint }]}>
                        {item.image ? (
                          <Image
                            source={item.image}
                            style={[styles.image, { width: recImgW, height: IMAGE_H }]}
                            resizeMode="cover"
                          />
                        ) : null}
                        <View style={styles.badges} pointerEvents="none">
                          {(item.tags ?? []).filter(t => t !== 'SALE').map(t => (
                            <View key={t} style={[styles.badge, { backgroundColor: TAG_COLORS[t] }]}>
                              <Text style={styles.badgeText}>{t}</Text>
                            </View>
                          ))}
                        </View>
                        <Pressable
                          style={styles.heart}
                          onPress={() => addToWishlist(item)}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel={`Save ${item.name} to wishlist`}>
                          <Icon name="heart" size={14} color={INK} />
                        </Pressable>
                      </View>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.recPriceRow}>
                        <Text style={styles.price}>{money(item.price)}</Text>
                        {item.oldPrice !== undefined ? (
                          <Text style={styles.recOld}>{money(item.oldPrice)}</Text>
                        ) : null}
                        {offPercent(item.price, item.oldPrice) > 0 ? (
                          <Text style={styles.recOff}>{offPercent(item.price, item.oldPrice)}% OFF</Text>
                        ) : null}
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

          <View style={styles.courier}>
            <View style={styles.courierIcon}>
              <Icon name="truck" size={18} color={GOLD_DARK} />
            </View>
            <View style={styles.courierBody}>
              <Text style={styles.courierKicker}>
                COMPLIMENTARY COURIER <Text style={{ color: GOLD }}>●</Text>
              </Text>
              <Text style={styles.courierText}>
                Free standard express shipping on all wishlist items when you order today.
              </Text>
            </View>
          </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  list: { paddingHorizontal: 12, paddingBottom: 24 },
  column: { justifyContent: 'space-between' },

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
    alignItems: 'center',
    marginTop: 6,
  },
  title: { fontSize: 22, fontWeight: '800', color: INK },
  count: { fontSize: 8, fontWeight: '600', color: MUTED, letterSpacing: 0.6 },
  select: { fontSize: 10, fontWeight: '700', color: INK },

  pills: { flexDirection: 'row', marginTop: 14, marginBottom: 14 },
  pill: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  pillOn: { backgroundColor: INK, borderColor: INK },
  pillText: { fontSize: 8, fontWeight: '700', letterSpacing: 0.6, color: INK },
  pillTextOn: { color: WHITE },

  card: {
    width: '48.5%',
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: LINE,
  },
  imageBox: { height: IMAGE_H, borderRadius: 10, overflow: 'hidden' },
  image: { position: 'absolute', top: 0, left: 0 },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { position: 'absolute', left: 6, top: 6 },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 7,
    marginBottom: 4,
    alignSelf: 'flex-start',
  },
  lowBadge: { backgroundColor: '#F8D9A6' },
  outBadge: { backgroundColor: INK },
  outBadgeText: { color: WHITE },
  badgeText: { fontSize: 7, fontWeight: '800', letterSpacing: 0.6, color: INK },

  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 10,
  },
  name: { flex: 1, fontSize: 11, fontWeight: '800', color: INK, paddingRight: 4 },
  priceCol: { alignItems: 'flex-end' },
  price: { fontSize: 11, fontWeight: '800', color: INK },
  oldPrice: { fontSize: 8, color: MUTED, textDecorationLine: 'line-through', marginTop: 1 },
  offText: { fontSize: 8, fontWeight: '800', color: '#1B7F4B', marginTop: 2 },
  variant: { fontSize: 9, color: MUTED, marginTop: 3 },

  bagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1EDE4',
    marginTop: 10,
  },
  bagBtnOff: { opacity: 0.4 },
  bagText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: INK, marginLeft: 6 },

  recWrap: { marginTop: 8, marginBottom: 18 },
  recHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recTitle: { fontSize: 16, fontWeight: '800', color: INK },
  recSub: { fontSize: 8, letterSpacing: 1.2, color: MUTED },
  recList: { paddingTop: 12 },
  recCard: {
    width: REC_CARD_W,
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 8,
    marginRight: 12,
    borderWidth: 1,
    borderColor: LINE,
  },
  recImage: { height: IMAGE_H, borderRadius: 10, overflow: 'hidden', marginBottom: 8 },
  recPriceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 3 },
  recOld: { fontSize: 9, color: MUTED, textDecorationLine: 'line-through', marginLeft: 6 },
  recOff: { fontSize: 8, fontWeight: '800', color: '#1B7F4B', marginLeft: 6 },

  courier: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBF1DC',
    borderRadius: 14,
    padding: 12,
    marginTop: 6,
  },
  courierIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F8D9A6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  courierBody: { flex: 1, marginLeft: 10 },
  courierKicker: { fontSize: 7, fontWeight: '800', letterSpacing: 1, color: INK },
  courierText: { fontSize: 9, lineHeight: 13, color: INK, marginTop: 3 },

  emptyBox: { alignItems: 'center', paddingVertical: 50 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: INK },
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