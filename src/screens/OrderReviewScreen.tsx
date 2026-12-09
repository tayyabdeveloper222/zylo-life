import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCart } from '../cart/CartContext';
import { useAuth } from '../auth/AuthContext';
import { useServerCart } from '../cart/serverCart';
import { deleteCartItem } from '../api/cartApi';
import { SAVED_CARD } from '../cart/checkoutData';
import { Order } from '../cart/orderTypes';

import { GOLD, GOLD_DARK, INK, WHITE, MUTED, LINE } from '../theme/colors';

const BG = '#FFFFFF';
const PRODUCT_IMG = require('../../assets/images/product.png');
const THUMB_W = 46;
const THUMB_H = 56;
const NO_IMAGE_TINT = '#E4DDD0';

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

export default function OrderReviewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const [busy, setBusy] = useState(false);

  // Address, courier and payment choice come from the earlier steps; the bag itself
  // comes from the server, the same data as the Cart, Checkout and Payment pages.
  const { discountPct, address, courier, method, clearCart } = useCart();
  const { user, accessToken } = useAuth();
  const { lines: items, subtotal, loading, error, reload } = useServerCart(accessToken);
  const discount = Math.round(((subtotal * discountPct) / 100) * 100) / 100;
  const total = subtotal - discount + courier.price;
  const owner = user?.name?.trim() || 'Zylo Member';
  const canPlace = !loading && !error && items.length > 0;

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const placeOrder = async () => {
    if (!canPlace) {
      return;
    }
    setBusy(true);
    try {
      // TODO: send the order to the create-order API and use its response (real order
      // reference, dates) for the confirmation screen. Until then the order itself is
      // simulated.
      await new Promise<void>(resolve => setTimeout(resolve, 800));

      // Remove the ordered products from the server bag. Best effort: if one delete
      // fails the order still goes through (the item just stays in the bag).
      if (accessToken) {
        const results = await Promise.allSettled(
          items.filter(i => i.id).map(i => deleteCartItem(i.id, accessToken)),
        );
        if (__DEV__) {
          results.forEach(r => {
            if (r.status === 'rejected') {
              console.log('deleteCartItem failed:', r.reason);
            }
          });
        }
      }

      const DAY = 24 * 60 * 60 * 1000;
      const now = Date.now();
      const brand = SAVED_CARD.brand[0] + SAVED_CARD.brand.slice(1).toLowerCase();
      const order: Order = {
        reference: `ZY-${String(now).slice(-6)}`,
        placedAt: now,
        items: items.map(i => ({
          id: i.id,
          name: i.name,
          color: i.color,
          size: i.size,
          qty: i.qty,
          price: i.price,
          image: i.image,
          tint: NO_IMAGE_TINT,
        })),
        total,
        courierName: courier.name,
        shippingPrice: courier.price,
        deliveryFrom: now + courier.minDays * DAY,
        deliveryTo: now + courier.maxDays * DAY,
        paymentLabel:
          method === 'card' ? `${brand} • • ${SAVED_CARD.last4}` : 'Cash on Delivery',
        address: { name: owner, line1: address.line1, line2: address.line2 },
      };

      clearCart();
      navigation.reset({
        index: 1,
        routes: [{ name: 'Tabs' }, { name: 'OrderConfirmation', params: { order } }],
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.title}>ORDER REVIEW</Text>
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
        {/* Stepper */}
        <View style={styles.stepper}>
          <View style={styles.stepLine} />
          <View style={styles.stepRow}>
            <View style={styles.stepItem}>
              <View style={[styles.stepDot, styles.stepDotOn]}>
                <Text style={styles.stepNumOn}>✓</Text>
              </View>
              <Text style={styles.stepLabel}>DELIVERY</Text>
            </View>
            <View style={styles.stepItem}>
              <View style={[styles.stepDot, styles.stepDotOn]}>
                <Text style={styles.stepNumOn}>✓</Text>
              </View>
              <Text style={styles.stepLabel}>PAYMENT</Text>
            </View>
            <View style={styles.stepItem}>
              <View style={[styles.stepDot, styles.stepDotOn]}>
                <Text style={styles.stepNumOn}>3</Text>
              </View>
              <Text style={[styles.stepLabel, styles.stepLabelOn]}>REVIEW</Text>
            </View>
          </View>
        </View>

        {/* Bag contents */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>
              <Text style={styles.cardIcon}>▢ </Text>BAG CONTENTS
            </Text>
            <Pressable
              hitSlop={8}
              onPress={() => navigation.navigate('Tabs', { screen: 'Cart' })}>
              <Text style={styles.editLink}>EDIT BAG  ✎</Text>
            </Pressable>
          </View>

          {loading && items.length === 0 ? <Text style={styles.stateText}>Loading your bag…</Text> : null}
          {error ? (
            <Pressable onPress={reload} hitSlop={8}>
              <Text style={styles.errorText}>{error} Tap to retry.</Text>
            </Pressable>
          ) : null}
          {!loading && !error && items.length === 0 ? (
            <Text style={styles.stateText}>Your bag is empty.</Text>
          ) : null}

          {items.map((item, i) => (
            <View key={`${item.id || 'row'}-${i}`} style={[styles.itemRow, i > 0 && styles.itemDivider]}>
              <View style={[styles.thumb, { backgroundColor: NO_IMAGE_TINT }]}>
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
                    {item.size ? `Size ${item.size} • ` : ''}Qty {item.qty}
                  </Text>
                </View>
              </View>
              <Text style={styles.itemPrice}>{money(item.price * item.qty)}</Text>
            </View>
          ))}
        </View>

        {/* Fulfillment & payment */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>FULFILLMENT & PAYMENT</Text>
            <Pressable hitSlop={8} onPress={() => navigation.popTo('Checkout')}>
              <Text style={styles.editLink}>EDIT  ✎</Text>
            </Pressable>
          </View>

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.colKicker}>DELIVERY</Text>
              <Text style={styles.colMain}>{owner}</Text>
              <Text style={styles.colSub} numberOfLines={2}>
                {address.line1}, {address.line2}
              </Text>
              <Text style={styles.method}>
                ϟ {courier.name} ({courier.eta})
              </Text>
            </View>
            <View style={styles.colDivider} />
            <View style={styles.col}>
              <Text style={styles.colKicker}>PAYMENT</Text>
              {method === 'card' ? (
                <>
                  <View style={styles.payRow}>
                    <View style={styles.mc}>
                      <View style={[styles.mcCircle, { backgroundColor: '#E5322D' }]} />
                      <View style={[styles.mcCircle, styles.mcRight, { backgroundColor: GOLD }]} />
                    </View>
                    <Text style={styles.colMain}>  •••• {SAVED_CARD.last4}</Text>
                  </View>
                  <Text style={styles.colSub}>
                    {SAVED_CARD.brand[0] + SAVED_CARD.brand.slice(1).toLowerCase()} · Exp{' '}
                    {SAVED_CARD.exp}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.colMain}>Cash on Delivery</Text>
                  <Text style={styles.colSub}>Pay in cash when your order arrives</Text>
                </>
              )}
              <Text style={styles.colSub}>All taxes included</Text>
            </View>
          </View>
        </View>

        {/* Summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>SUMMARY</Text>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Subtotal</Text>
            <Text style={styles.sumValue}>{money(subtotal)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>
              {courier.price === 0 ? `Complimentary ${courier.name} Shipping` : `${courier.name} Shipping`}
            </Text>
            <Text style={styles.free}>{courier.price === 0 ? 'FREE' : money(courier.price)}</Text>
          </View>
          {discount > 0 ? (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Voucher ({discountPct}%)</Text>
              <Text style={styles.sumValue}>−{money(discount)}</Text>
            </View>
          ) : null}
          <View style={styles.sumDivider} />
          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>TOTAL</Text>
              <Text style={styles.vat}>Duties & taxes included</Text>
            </View>
            <View style={styles.totalRight}>
              <Text style={styles.totalValue}>{money(total)}</Text>
              <Text style={styles.currency}>INR</Text>
            </View>
          </View>
        </View>

        <Text style={styles.terms}>
          By clicking <Text style={styles.termsBold}>Place Order</Text>, you agree to the ZYLO LIFE{' '}
          <Text style={styles.termsLink}>Terms of Sale</Text> and{' '}
          <Text style={styles.termsLink}>Privacy Policy</Text>.
        </Text>
      </ScrollView>

      {/* Sticky bar */}
      <View style={styles.bar}>
        <Pressable
          disabled={busy || !canPlace}
          onPress={placeOrder}
          style={({ pressed }) => [styles.placeBtn, (pressed || busy || !canPlace) && styles.pressed]}>
          <Text style={styles.placeLeft}>
            ▣  {busy ? 'PLACING ORDER…' : method === 'cod' ? 'PLACE ORDER' : 'PLACE ORDER & PAY'}
          </Text>
          <Text style={styles.placeRight}>{loading ? '…' : money(total)}  →</Text>
        </Pressable>
        <View style={styles.trustRow}>
          <Text style={styles.trust}>▣ 256-Bit{'\n'}  Encrypted</Text>
          <Text style={styles.trust}>↺ Free{'\n'}  Returns</Text>
          <Text style={styles.trust}>✓ Guaranteed{'\n'}  Authentic</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  scroll: { paddingHorizontal: 14, paddingBottom: 20 },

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

  stepper: { paddingVertical: 10, paddingHorizontal: 6 },
  stepLine: { position: 'absolute', left: 50, right: 50, top: 22, height: 2, backgroundColor: INK },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stepItem: { alignItems: 'center', width: 70 },
  stepDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepDotOn: { backgroundColor: INK },
  stepNumOn: { fontSize: 10, fontWeight: '800', color: WHITE },
  stepLabel: { fontSize: 7, letterSpacing: 1, color: MUTED, marginTop: 6 },
  stepLabelOn: { color: INK, fontWeight: '800' },

  card: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 12,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.6, color: INK },
  cardIcon: { color: GOLD_DARK },
  editLink: { fontSize: 7, fontWeight: '800', letterSpacing: 0.8, color: MUTED },

  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  itemDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: LINE },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: 6, overflow: 'hidden' },
  thumbImg: { position: 'absolute', top: 0, left: 0, width: THUMB_W, height: THUMB_H },
  itemBody: { flex: 1, marginLeft: 12, paddingRight: 8 },
  itemName: { fontSize: 11, fontWeight: '800', color: INK },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  swatch: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: LINE, marginRight: 6 },
  itemDetail: { fontSize: 9, lineHeight: 14, color: MUTED },
  stateText: { fontSize: 10, color: MUTED, textAlign: 'center', paddingVertical: 8 },
  errorText: { fontSize: 10, color: '#B3261E', textAlign: 'center', paddingVertical: 8 },
  itemPrice: { fontSize: 13, fontWeight: '800', color: INK },

  twoCol: { flexDirection: 'row' },
  col: { flex: 1 },
  colDivider: { width: StyleSheet.hairlineWidth, backgroundColor: LINE, marginHorizontal: 12 },
  colKicker: { fontSize: 7, letterSpacing: 1.2, color: MUTED, marginBottom: 6 },
  colMain: { fontSize: 11, fontWeight: '700', color: INK },
  colSub: { fontSize: 9, lineHeight: 14, color: MUTED, marginTop: 4 },
  method: { fontSize: 9, fontWeight: '700', color: GOLD_DARK, marginTop: 8 },
  payRow: { flexDirection: 'row', alignItems: 'center' },
  mc: { width: 26, height: 16, justifyContent: 'center', borderRadius: 3, backgroundColor: '#1F1F1F' },
  mcCircle: { width: 9, height: 9, borderRadius: 5, position: 'absolute', left: 5 },
  mcRight: { left: 11, opacity: 0.9 },

  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  sumLabel: { fontSize: 10, color: MUTED },
  sumValue: { fontSize: 10, color: INK },
  free: { fontSize: 9, fontWeight: '800', letterSpacing: 0.6, color: GOLD_DARK },
  sumDivider: { height: StyleSheet.hairlineWidth, backgroundColor: '#D8D0C0', marginTop: 14 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
  },
  totalLabel: { fontSize: 13, fontWeight: '800', letterSpacing: 1, color: INK },
  vat: { fontSize: 7, color: MUTED, marginTop: 3 },
  totalRight: { alignItems: 'flex-end' },
  totalValue: { fontSize: 24, fontWeight: '800', color: INK },
  currency: { fontSize: 7, letterSpacing: 1, color: MUTED, marginTop: 2 },

  terms: {
    fontSize: 8,
    lineHeight: 13,
    color: MUTED,
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 10,
  },
  termsBold: { fontWeight: '800', color: INK },
  termsLink: { color: INK, textDecorationLine: 'underline' },

  bar: {
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  placeBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: INK,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  placeLeft: { color: WHITE, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  placeRight: { color: WHITE, fontSize: 11, fontWeight: '800' },
  trustRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingHorizontal: 4 },
  trust: { fontSize: 7, lineHeight: 10, color: MUTED },
});