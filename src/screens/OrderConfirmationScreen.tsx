import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootStack';

import { GOLD, GOLD_DARK, INK, WHITE, MUTED, LINE } from '../theme/colors';

const BG = '#FFFFFF';
const PRODUCT_IMG = require('../../assets/images/product.png');
const THUMB_W = 60;
const THUMB_H = 52;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};
const longDate = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`.toUpperCase();
};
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

export default function OrderConfirmationScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'OrderConfirmation'>>();
  const order = params.order;

  const sameDay = shortDate(order.deliveryFrom) === shortDate(order.deliveryTo);
  const count = order.items.reduce((n, i) => n + i.qty, 0);

  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
  const keepShopping = () =>
    navigation.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'Shop' } }] });
  const track = () => navigation.navigate('OrderTracking', { order });

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={goHome} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.title}>ORDER CONFIRMED</Text>
          <Text style={styles.titleSub}>ZYLO LIFE</Text>
        </View>
        <View style={styles.secure}>
          <Text style={styles.secureLock}>▣</Text>
          <Text style={styles.secureText}>SECURE</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>●</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.checkCircle}>
            <Text style={styles.checkMark}>✓</Text>
            <View style={styles.sparkle}>
              <Text style={styles.sparkleText}>✦</Text>
            </View>
          </View>
          <Text style={styles.confirmed}>CONFIRMED & SECURED</Text>
          <Text style={styles.heroTitle}>THANK YOU FOR YOUR{'\n'}ORDER</Text>
        </View>

        {/* Reference */}
        <View style={styles.card}>
          <View style={styles.refRow}>
            <View>
              <Text style={styles.kicker}>ORDER REFERENCE</Text>
              <Text style={styles.reference}>#{order.reference}</Text>
            </View>
            <View style={styles.status}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>PREPARING</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.estRow}>
            <Text style={styles.estText}>
              <Text style={styles.estIcon}>▭  </Text>
              Est. Delivery{' '}
              <Text style={styles.bold}>
                {sameDay
                  ? shortDate(order.deliveryFrom)
                  : `${shortDate(order.deliveryFrom)} – ${shortDate(order.deliveryTo)}`}
              </Text>
            </Text>
            <View style={styles.tagPill}>
              <Text style={styles.tagText}>
                {order.shippingPrice === 0 ? 'COMPLIMENTARY' : money(order.shippingPrice)}
              </Text>
            </View>
          </View>
        </View>

        {/* Items */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>CURATED PIECES ({count})</Text>
            <Text style={styles.date}>{longDate(order.placedAt)}</Text>
          </View>

          {order.items.map((item, i) => (
            <View key={`${item.id || 'row'}-${i}`} style={styles.itemRow}>
              <View style={[styles.thumb, { backgroundColor: item.tint }]}>
                <Image
                  source={item.image ? { uri: item.image } : PRODUCT_IMG}
                  style={styles.thumbImg}
                  resizeMode="cover"
                />
              </View>
              <View style={styles.itemBody}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={styles.detailRow}>
                  {item.color ? <View style={[styles.swatch, { backgroundColor: item.color }]} /> : null}
                  <Text style={styles.itemDetail}>
                    {item.size ? `Size ${item.size} • ` : ''}Qty {String(item.qty).padStart(2, '0')}
                  </Text>
                </View>
              </View>
              <Text style={styles.itemPrice}>{money(item.price * item.qty)}</Text>
            </View>
          ))}

          <View style={styles.divider} />
          <View style={styles.paidRow}>
            <View>
              <Text style={styles.kicker}>{order.paymentLabel === 'Cash on Delivery' ? 'TOTAL TO PAY ON DELIVERY' : 'TOTAL PAID'}</Text>
              <Text style={styles.paidWith}>▬  {order.paymentLabel}</Text>
            </View>
            <Text style={styles.paidTotal}>{money(order.total)}</Text>
          </View>
        </View>

        {/* Destination */}
        <View style={[styles.card, styles.destCard]}>
          <View style={styles.destIcon}>
            <Text style={styles.destGlyph}>◎</Text>
          </View>
          <View style={styles.destBody}>
            <Text style={styles.kicker}>DELIVERY DESTINATION</Text>
            <Text style={styles.destName}>{order.address.name}</Text>
            <Text style={styles.destLine}>
              {order.address.line1}, {order.address.line2}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <Pressable onPress={track} style={({ pressed }) => [styles.trackBtn, pressed && styles.pressed]}>
          <Text style={styles.trackText}>TRACK SHIPMENT  →</Text>
        </Pressable>
        <Pressable onPress={keepShopping} style={({ pressed }) => [styles.shopBtn, pressed && styles.pressed]}>
          <Text style={styles.shopText}>CONTINUE SHOPPING</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  bold: { fontWeight: '800', color: INK },
  scroll: { paddingHorizontal: 14, paddingBottom: 24 },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  back: { width: 28, height: 28, justifyContent: 'center' },
  backText: { fontSize: 26, lineHeight: 28, color: INK },
  headerTitle: { flex: 1, marginLeft: 6 },
  title: { fontSize: 14, fontWeight: '800', letterSpacing: 1.4, color: INK },
  titleSub: { fontSize: 7, letterSpacing: 1.2, color: MUTED, marginTop: 2 },
  secure: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1EDE4',
    borderRadius: 12,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  secureLock: { fontSize: 8, color: INK, marginRight: 4 },
  secureText: { fontSize: 7, fontWeight: '800', letterSpacing: 1, color: INK },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  avatarText: { fontSize: 10, color: WHITE },

  hero: { alignItems: 'center', paddingTop: 18, paddingBottom: 18 },
  checkCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#ECE7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { fontSize: 26, fontWeight: '800', color: INK },
  sparkle: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleText: { fontSize: 9, color: WHITE },
  confirmed: { fontSize: 8, fontWeight: '800', letterSpacing: 1.4, color: GOLD_DARK, marginTop: 18 },
  heroTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: INK,
    textAlign: 'center',
    marginTop: 8,
  },

  card: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 12,
  },
  kicker: { fontSize: 7, letterSpacing: 1.2, color: MUTED },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: LINE, marginVertical: 12 },

  refRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reference: { fontSize: 18, fontWeight: '800', color: INK, marginTop: 5 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1EDE4',
    borderRadius: 12,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GOLD, marginRight: 6 },
  statusText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: INK },
  estRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  estText: { fontSize: 10, color: MUTED },
  estIcon: { color: MUTED },
  tagPill: {
    backgroundColor: '#F1EDE4',
    borderRadius: 4,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  tagText: { fontSize: 7, fontWeight: '700', letterSpacing: 0.8, color: MUTED },

  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, color: INK },
  date: { fontSize: 7, letterSpacing: 0.8, color: MUTED },
  itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: 6, overflow: 'hidden' },
  thumbImg: { position: 'absolute', top: 0, left: 0, width: THUMB_W, height: THUMB_H },
  itemBody: { flex: 1, marginLeft: 12, paddingRight: 8 },
  itemName: { fontSize: 11, fontWeight: '800', color: INK },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  swatch: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: LINE, marginRight: 5 },
  itemDetail: { fontSize: 8, lineHeight: 13, color: MUTED },
  itemPrice: { fontSize: 12, fontWeight: '800', color: INK },
  paidRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  paidWith: { fontSize: 9, color: MUTED, marginTop: 5 },
  paidTotal: { fontSize: 18, fontWeight: '800', color: INK },

  destCard: { flexDirection: 'row', alignItems: 'center' },
  destIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1EDE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destGlyph: { fontSize: 15, color: MUTED },
  destBody: { flex: 1, marginLeft: 12 },
  destName: { fontSize: 12, fontWeight: '800', color: INK, marginTop: 4 },
  destLine: { fontSize: 9, color: MUTED, marginTop: 3 },

  trackBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  trackText: { color: WHITE, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  shopBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  shopText: { color: INK, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
});