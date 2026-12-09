import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootStack';

import { GOLD, INK, WHITE, MUTED, LINE } from '../theme/colors';

const BG = '#FFFFFF';
const PRODUCT_IMG = require('../../assets/images/product.png');
const THUMB_W = 64;
const THUMB_H = 80;
const SOFT = '#F5F2EA';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};
const fullDate = (ms: number) => `${shortDate(ms)}, ${new Date(ms).getFullYear()}`;
const timeOf = (ms: number) => {
  const d = new Date(ms);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`;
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

type Step = { label: string; right: string; state: 'done' | 'current' | 'pending'; note?: string };

export default function OrderTrackingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<RootStackParamList, 'OrderTracking'>>();
  const order = params.order;

  const sameDay = shortDate(order.deliveryFrom) === shortDate(order.deliveryTo);
  const estimate = sameDay
    ? shortDate(order.deliveryFrom)
    : `${shortDate(order.deliveryFrom)} – ${shortDate(order.deliveryTo)}`;

  const subtotal = order.items.reduce((n, i) => n + i.price * i.qty, 0);
  const discount = Math.max(0, Math.round((subtotal + order.shippingPrice - order.total) * 100) / 100);
  const isCod = order.paymentLabel === 'Cash on Delivery';

  // Only the placement time is real today. The later steps stay pending until the
  // backend sends shipment updates (see TODO below).
  const steps: Step[] = [
    {
      label: 'Order Placed',
      right: `${shortDate(order.placedAt)}, ${timeOf(order.placedAt)}`,
      state: 'done',
    },
    { label: 'Processing', right: 'In progress', state: 'current' },
    {
      label: 'Shipped',
      right: 'Pending',
      state: 'pending',
      note: `${order.courierName} • Tracking number appears once shipped`,
    },
    { label: 'Delivered', right: `Est. ${estimate}`, state: 'pending' },
  ];

  const help = () => navigation.navigate('HelpSupport');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          Order #{order.reference}
        </Text>
        <View style={styles.back} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Status + timeline */}
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>Preparing</Text>
            </View>
            <Text style={styles.est}>
              Est. Delivery: <Text style={styles.bold}>{estimate}</Text>
            </Text>
          </View>
          <View style={styles.divider} />

          {steps.map((step, i) => {
            const last = i === steps.length - 1;
            const filled = step.state !== 'pending';
            return (
              <View key={step.label} style={styles.stepRow}>
                <View style={styles.rail}>
                  <View
                    style={[
                      styles.dot,
                      filled && styles.dotFilled,
                      step.state === 'current' && styles.dotCurrent,
                    ]}
                  />
                  {!last ? (
                    <View style={[styles.line, step.state === 'done' && styles.lineDone]} />
                  ) : null}
                </View>
                <View style={styles.stepBody}>
                  <View style={styles.stepTop}>
                    <Text style={[styles.stepLabel, !filled && styles.stepLabelPending]}>
                      {step.label}
                    </Text>
                    <Text style={styles.stepRight}>{step.right}</Text>
                  </View>
                  {step.note ? (
                    <View style={styles.noteBox}>
                      <Text style={styles.noteText}>{step.note}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Items */}
        <Text style={styles.sectionLabel}>Items Ordered</Text>
        <View style={styles.card}>
          {order.items.map((item, i) => (
            <View
              key={`${item.id || 'row'}-${i}`}
              style={[styles.itemRow, i > 0 && styles.itemDivider]}>
              <View style={[styles.thumb, { backgroundColor: item.tint }]}>
                <Image
                  source={item.image ? { uri: item.image } : PRODUCT_IMG}
                  style={styles.thumbImg}
                  resizeMode="cover"
                />
              </View>
              <View style={styles.itemBody}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.name}
                </Text>
                <View style={styles.detailRow}>
                  {item.color ? <View style={[styles.swatch, { backgroundColor: item.color }]} /> : null}
                  <Text style={styles.itemDetail}>{item.size ? `Size ${item.size}` : ''}</Text>
                </View>
                <View style={styles.itemBottom}>
                  <Text style={styles.itemDetail}>Qty: {item.qty}</Text>
                  <Text style={styles.itemPrice}>{money(item.price * item.qty)}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Shipping & payment */}
        <Text style={styles.sectionLabel}>Shipping & Payment</Text>
        <View style={styles.card}>
          <Text style={styles.kicker}>Shipping Address</Text>
          <Text style={styles.addrName}>{order.address.name}</Text>
          <Text style={styles.addrLine}>
            {order.address.line1}, {order.address.line2}
          </Text>
          <Text style={styles.courier}>Courier: {order.courierName}</Text>

          <View style={styles.divider} />
          <View style={styles.payRow}>
            <Text style={styles.kicker}>Payment Method</Text>
            <Text style={styles.payValue}>{order.paymentLabel}</Text>
          </View>

          <View style={styles.divider} />
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Subtotal</Text>
            <Text style={styles.sumValue}>{money(subtotal)}</Text>
          </View>
          {discount > 0 ? (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Discount</Text>
              <Text style={styles.sumValue}>− {money(discount)}</Text>
            </View>
          ) : null}
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Shipping</Text>
            <Text style={styles.sumValue}>
              {order.shippingPrice === 0 ? 'Free' : money(order.shippingPrice)}
            </Text>
          </View>
          <View style={styles.totalRule} />
          <View style={styles.sumRow}>
            <Text style={styles.totalLabel}>{isCod ? 'Total to pay on delivery' : 'Total'}</Text>
            <Text style={styles.totalValue}>{money(order.total)}</Text>
          </View>
        </View>

        <Pressable onPress={help} style={({ pressed }) => [styles.helpBtn, pressed && styles.pressed]}>
          <Text style={styles.helpText}>?  Need Help with this Order?</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

// TODO: when the backend has an order-status / shipment endpoint, load it here with
// order.reference and fill "Processing", "Shipped" (courier + tracking number) and
// "Delivered" with real timestamps.

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  bold: { fontWeight: '800', color: INK },
  scroll: { paddingHorizontal: 14, paddingBottom: 28 },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  back: { width: 28, height: 28, justifyContent: 'center' },
  backText: { fontSize: 28, lineHeight: 30, color: INK },
  title: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '800', color: INK },

  card: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 10,
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: LINE, marginVertical: 12 },
  sectionLabel: { fontSize: 11, fontWeight: '800', color: MUTED, marginTop: 18, marginLeft: 4 },
  kicker: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4, color: MUTED },

  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusPill: { backgroundColor: INK, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 },
  statusPillText: { color: WHITE, fontSize: 10, fontWeight: '800' },
  est: { fontSize: 10, color: MUTED },

  stepRow: { flexDirection: 'row' },
  rail: { width: 20, alignItems: 'center' },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: LINE,
    backgroundColor: WHITE,
    marginTop: 3,
  },
  dotFilled: { backgroundColor: INK, borderColor: INK },
  dotCurrent: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: GOLD, marginTop: 1 },
  line: { flex: 1, width: 2, backgroundColor: LINE, marginVertical: 2 },
  lineDone: { backgroundColor: INK },
  stepBody: { flex: 1, marginLeft: 10, paddingBottom: 18 },
  stepTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepLabel: { fontSize: 13, fontWeight: '800', color: INK },
  stepLabelPending: { color: MUTED, fontWeight: '600' },
  stepRight: { fontSize: 9, color: MUTED },
  noteBox: { backgroundColor: SOFT, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10, marginTop: 8 },
  noteText: { fontSize: 9, color: MUTED },

  itemRow: { flexDirection: 'row' },
  itemDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: LINE, marginTop: 12, paddingTop: 12 },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: 8, overflow: 'hidden' },
  thumbImg: { position: 'absolute', top: 0, left: 0, width: THUMB_W, height: THUMB_H },
  itemBody: { flex: 1, marginLeft: 12, justifyContent: 'space-between' },
  itemName: { fontSize: 12, fontWeight: '800', color: INK },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  swatch: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: LINE, marginRight: 6 },
  itemDetail: { fontSize: 9, color: MUTED },
  itemBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  itemPrice: { fontSize: 12, fontWeight: '800', color: INK },

  addrName: { fontSize: 12, fontWeight: '800', color: INK, marginTop: 6 },
  addrLine: { fontSize: 11, lineHeight: 17, color: INK, marginTop: 3 },
  courier: { fontSize: 9, color: MUTED, marginTop: 6 },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payValue: { fontSize: 11, fontWeight: '700', color: INK },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  sumLabel: { fontSize: 11, color: MUTED },
  sumValue: { fontSize: 11, fontWeight: '700', color: INK },
  totalRule: { height: StyleSheet.hairlineWidth, backgroundColor: LINE, marginTop: 10 },
  totalLabel: { fontSize: 12, fontWeight: '800', color: INK },
  totalValue: { fontSize: 14, fontWeight: '800', color: INK },

  helpBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  helpText: { color: INK, fontSize: 11, fontWeight: '800' },
});