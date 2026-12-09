import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCart } from '../cart/CartContext';
import { useAuth } from '../auth/AuthContext';
import { useServerCart } from '../cart/serverCart';
import { SAVED_CARD } from '../cart/checkoutData';

const BG = '#FFFFFF';
const GOLD = '#EFBA5D';
const GOLD_DARK = '#B8801F';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const ERROR = '#B3261E';

const STEPS = ['SHIPPING', 'PAYMENT', 'REVIEW'];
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

export default function PaymentScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();

  const { discountPct, address, courier, method, setMethod, applyVoucher } = useCart();
  const { user, accessToken } = useAuth();
  // The bag comes from the server, the same data as the Cart and Checkout pages.
  const { count, subtotal, loading, error, reload } = useServerCart(accessToken);
  const discount = Math.round(((subtotal * discountPct) / 100) * 100) / 100;
  const total = subtotal - discount + courier.price;
  const owner = user?.name?.trim() || 'Zylo Member';
  const canContinue = !loading && !error && count > 0;
  const [cvv, setCvv] = useState('');
  const [sameBilling, setSameBilling] = useState(true);
  const [promo, setPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const step = 2;
  const cvvError = submitted && method === 'card' && cvv.length < 3 ? 'Enter the 3-digit security code.' : null;

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const review = () => {
    if (!canContinue) {
      return;
    }
    setSubmitted(true);
    if (method === 'card' && cvv.length < 3) {
      return;
    }
    navigation.navigate('OrderReview');
  };

  const Radio = ({ on }: { on: boolean }) => (
    <View style={[styles.radio, on && styles.radioOn]}>
      {on ? <View style={styles.radioDot} /> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.title}>PAYMENT</Text>
          <Text style={styles.title}>METHOD</Text>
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}>
        {/* Stepper */}
        <View style={styles.stepper}>
          <View style={styles.stepLine} />
          <View style={styles.stepRow}>
            {STEPS.map((label, i) => {
              const n = i + 1;
              const active = n === step;
              const done = n < step;
              return (
                <View key={label} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepDot,
                      done && styles.stepDotDone,
                      active && styles.stepDotOn,
                    ]}>
                    <Text style={[styles.stepNum, active && styles.stepNumOn]}>
                      {done ? '✓' : n}
                    </Text>
                  </View>
                  <Text style={[styles.stepLabel, active && styles.stepLabelOn]}>{label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Express checkout */}
        <View style={styles.expressHead}>
          <Text style={styles.kicker}>EXPRESS CHECKOUT</Text>
          <Text style={styles.instant}>ϟ Instant</Text>
        </View>
        <View style={styles.expressRow}>
          {/* TODO: connect Apple/Google Pay */}
          <Pressable style={[styles.express, styles.expressDark]}>
            <Text style={styles.expressDarkText}>▮  Pay</Text>
          </Pressable>
          {/* TODO: connect PayPal */}
          <Pressable style={[styles.express, styles.expressGold]}>
            <Text style={styles.expressGoldText}>P PayPal</Text>
          </Pressable>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR CHOOSE PAYMENT METHOD</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Card */}
        <Pressable
          onPress={() => setMethod('card')}
          style={[styles.option, method === 'card' && styles.optionOn]}>
          <View style={styles.optionRow}>
            <Radio on={method === 'card'} />
            <View style={styles.optionBody}>
              <Text style={styles.optionTitle}>CREDIT / DEBIT CARD</Text>
              <Text style={styles.optionSub}>Secure one-click encrypted checkout</Text>
            </View>
            <View style={styles.brands}>
              <View style={styles.brand}>
                <Text style={styles.brandText}>MC</Text>
              </View>
              <View style={styles.brand}>
                <Text style={styles.brandText}>VISA</Text>
              </View>
            </View>
          </View>

          {method === 'card' ? (
            <View style={styles.cardPanel}>
              <View style={styles.cardIcon}>
                <Text style={styles.cardIconText}>▬</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardBrand}>{SAVED_CARD.brand}</Text>
                <Text style={styles.cardHolder}>
                  {owner} · Exp {SAVED_CARD.exp}
                </Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.cardDots}>••••</Text>
                <Text style={styles.cardLast4}>{SAVED_CARD.last4}</Text>
              </View>
              <TextInput
                value={cvv}
                onChangeText={t => setCvv(t.replace(/\D/g, '').slice(0, 4))}
                placeholder="•••"
                placeholderTextColor={MUTED}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                style={[styles.cvv, cvvError ? styles.cvvError : null]}
              />
            </View>
          ) : null}
          {method === 'card' && cvvError ? <Text style={styles.errorText}>{cvvError}</Text> : null}
        </Pressable>

        {/* Cash on delivery */}
        <Pressable
          onPress={() => setMethod('cod')}
          style={[styles.option, method === 'cod' && styles.optionOn]}>
          <View style={styles.optionRow}>
            <Radio on={method === 'cod'} />
            <View style={styles.optionBody}>
              <Text style={styles.optionTitle}>CASH ON DELIVERY</Text>
              <Text style={styles.optionSub}>Pay in cash when your order arrives</Text>
            </View>
            <Text style={styles.sideGlyph}>₹</Text>
          </View>
        </Pressable>

        {/* Billing */}
        <Pressable style={styles.billing} onPress={() => setSameBilling(!sameBilling)}>
          <View style={[styles.checkbox, sameBilling && styles.checkboxOn]}>
            {sameBilling ? <Text style={styles.checkMark}>✓</Text> : null}
          </View>
          <View style={styles.billingBody}>
            <Text style={styles.billingTitle}>Billing address matches shipping address</Text>
            <Text style={styles.billingSub}>
              {owner} • {address.line1}, {address.line2}
            </Text>
          </View>
        </Pressable>

        {/* Promo */}
        <View style={styles.promoRow}>
          <Text style={styles.promoGlyph}>◇</Text>
          <TextInput
            value={promo}
            onChangeText={t => {
              setPromo(t);
              setPromoMsg(null);
            }}
            placeholder="PROMO OR GIFT CODE"
            placeholderTextColor={MUTED}
            autoCapitalize="characters"
            style={styles.promoInput}
          />
          <Pressable
            style={styles.applyBtn}
            onPress={() => {
              const r = applyVoucher(promo);
              setPromoMsg({ ok: r.ok, text: r.message });
            }}>
            <Text style={styles.applyText}>APPLY</Text>
          </Pressable>
        </View>

        {promoMsg ? (
          <Text style={[styles.promoMsg, !promoMsg.ok && { color: ERROR }]}>{promoMsg.text}</Text>
        ) : null}

        <Text style={styles.encrypted}>▣  END-TO-END 256-BIT ENCRYPTED CHECKOUT</Text>
      </ScrollView>

      {/* Sticky bar */}
      <View style={styles.bar}>
        <View>
          <Text style={styles.barLabel}>TOTAL ({count} {count === 1 ? 'ITEM' : 'ITEMS'})</Text>
          <Text style={styles.barTotal}>{loading ? '…' : money(total)}</Text>
          {error ? (
            <Pressable onPress={reload} hitSlop={8}>
              <Text style={styles.barError}>Could not load your bag. Tap to retry.</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={review}
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.reviewBtn,
            (pressed || !canContinue) && styles.pressed,
          ]}>
          <Text style={styles.reviewText}>REVIEW ORDER  →</Text>
        </Pressable>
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
  title: { fontSize: 14, fontWeight: '800', letterSpacing: 1.6, color: INK, lineHeight: 17 },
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
  stepLine: { position: 'absolute', left: 50, right: 50, top: 22, height: 2, backgroundColor: LINE },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stepItem: { alignItems: 'center', width: 70 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#ECE7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: { backgroundColor: '#E2DDD0' },
  stepDotOn: { backgroundColor: INK },
  stepNum: { fontSize: 9, fontWeight: '800', color: MUTED },
  stepNumOn: { color: WHITE },
  stepLabel: { fontSize: 7, letterSpacing: 1, color: MUTED, marginTop: 6 },
  stepLabelOn: { color: INK, fontWeight: '800' },

  expressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 10,
  },
  kicker: { fontSize: 8, letterSpacing: 1.2, color: MUTED },
  instant: { fontSize: 8, fontWeight: '700', color: GOLD_DARK },
  expressRow: { flexDirection: 'row' },
  express: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expressDark: { backgroundColor: INK, marginRight: 8 },
  expressGold: { backgroundColor: '#FBEBC8', marginLeft: 8 },
  expressDarkText: { color: WHITE, fontSize: 12, fontWeight: '700' },
  expressGoldText: { color: '#1A3A7A', fontSize: 12, fontWeight: '800', fontStyle: 'italic' },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#D8D0C0' },
  dividerText: { fontSize: 7, letterSpacing: 1.2, color: MUTED, marginHorizontal: 10 },

  option: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginBottom: 10,
  },
  optionOn: { borderColor: INK },
  optionRow: { flexDirection: 'row', alignItems: 'center' },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ECE7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: WHITE, borderWidth: 2, borderColor: INK },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: INK },
  optionBody: { flex: 1, marginLeft: 12 },
  optionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, color: INK },
  optionSub: { fontSize: 8, color: MUTED, marginTop: 3 },
  sideGlyph: { fontSize: 16, color: MUTED },
  brands: { flexDirection: 'row' },
  brand: {
    backgroundColor: '#F1EDE4',
    borderRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 5,
    marginLeft: 4,
  },
  brandText: { fontSize: 6, fontWeight: '800', color: MUTED },
  klarnaTitleRow: { flexDirection: 'row', alignItems: 'center' },
  apr: {
    backgroundColor: '#F8D9A6',
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 7,
    marginLeft: 8,
  },
  aprText: { fontSize: 7, fontWeight: '800', color: INK },

  cardPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F1E8',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  cardIcon: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconText: { fontSize: 11, color: INK },
  cardBody: { flex: 1, marginLeft: 10 },
  cardBrand: { fontSize: 9, fontWeight: '800', letterSpacing: 0.4, color: INK },
  cardHolder: { fontSize: 7, color: MUTED, marginTop: 3 },
  cardRight: { alignItems: 'center', marginRight: 10 },
  cardDots: { fontSize: 9, color: INK, letterSpacing: 1 },
  cardLast4: { fontSize: 13, fontWeight: '800', color: INK },
  cvv: {
    width: 62,
    height: 38,
    borderRadius: 8,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: 'transparent',
    textAlign: 'center',
    fontSize: 14,
    color: INK,
    paddingVertical: 0,
  },
  cvvError: { borderColor: ERROR },
  errorText: { fontSize: 9, color: ERROR, marginTop: 8, textAlign: 'right' },

  billing: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 6,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: MUTED,
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: INK, borderColor: INK },
  checkMark: { fontSize: 11, color: WHITE, fontWeight: '800' },
  billingBody: { flex: 1, marginLeft: 12 },
  billingTitle: { fontSize: 10, fontWeight: '800', color: INK },
  billingSub: { fontSize: 8, lineHeight: 13, color: MUTED, marginTop: 3 },

  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 8,
    marginTop: 14,
  },
  promoGlyph: { fontSize: 14, color: MUTED, marginHorizontal: 8 },
  promoInput: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F5F1E8',
    paddingHorizontal: 10,
    fontSize: 9,
    color: INK,
    paddingVertical: 0,
  },
  applyBtn: {
    backgroundColor: '#ECE7DC',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginLeft: 8,
  },
  applyText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: INK },

  promoMsg: { fontSize: 9, color: '#3E7B4F', marginTop: 8, marginLeft: 4 },
  encrypted: { textAlign: 'center', fontSize: 7, letterSpacing: 1, color: GOLD_DARK, marginTop: 18 },

  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  barLabel: { fontSize: 7, letterSpacing: 1, color: MUTED },
  barError: { fontSize: 8, color: ERROR, marginTop: 2 },
  barTotal: { fontSize: 18, fontWeight: '800', color: INK, marginTop: 2 },
  reviewBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 20,
  },
  reviewText: { color: WHITE, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
});