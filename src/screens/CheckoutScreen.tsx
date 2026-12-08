import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCart } from '../cart/CartContext';
import { useAuth } from '../auth/AuthContext';
import { useServerCart } from '../cart/serverCart';
import { ADDRESSES, COURIERS } from '../cart/checkoutData';

import {
  BG,INK, WHITE, MUTED, LINE,
} from '../theme/colors';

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

export default function CheckoutScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();

  // Address and courier choices are still the built-in samples (no API yet).
  const { discountPct, address, courier, setAddressId, setCourierId } = useCart();
  const { user, accessToken } = useAuth();
  // The bag comes from the server, the same data as the Cart page.
  const { count, subtotal, loading, error, reload } = useServerCart(accessToken);
  const discount = Math.round(((subtotal * discountPct) / 100) * 100) / 100;
  const total = subtotal - discount + courier.price;
  const owner = user?.name?.trim() || 'Zylo Member';
  const addressId = address.id;
  const courierId = courier.id;

  const step = 1; // 1 = shipping, 2 = payment, 3 = review

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const canContinue = !loading && !error && count > 0;
  const next = () => {
    if (canContinue) navigation.navigate('Payment');
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.title}>CHECKOUT</Text>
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
            {STEPS.map((label, i) => {
              const n = i + 1;
              const active = n === step;
              const done = n < step;
              return (
                <View key={label} style={styles.stepItem}>
                  <View style={[styles.stepDot, (active || done) && styles.stepDotOn]}>
                    <Text style={[styles.stepNum, (active || done) && styles.stepNumOn]}>
                      {done ? '✓' : n}
                    </Text>
                  </View>
                  <Text style={[styles.stepLabel, active && styles.stepLabelOn]}>{label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Contact */}
        <View style={styles.contact}>
          <View style={styles.contactBody}>
            <Text style={styles.kicker}>CONTACT</Text>
            <Text style={styles.contactLine}>
              {user?.email ?? ''}
              {user?.phone ? <Text style={styles.contactPhone}>   •   {user.phone}</Text> : null}
            </Text>
          </View>
          {/* TODO: edit contact details */}
          <Pressable style={styles.editBtn}>
            <Text style={styles.editText}>EDIT</Text>
          </Pressable>
        </View>

        {/* Destination */}
        <View style={styles.sectionRow}>
          <Text style={styles.section}>DESTINATION</Text>
          {/* TODO: open the add-address form */}
          <Pressable hitSlop={8}>
            <Text style={styles.newAddr}>+  NEW ADDRESS</Text>
          </Pressable>
        </View>

        {ADDRESSES.map(a => {
          const selected = a.id === addressId;
          return (
            <Pressable
              key={a.id}
              onPress={() => setAddressId(a.id)}
              style={[styles.addrCard, selected && styles.addrCardOn]}>
              <View style={styles.addrTop}>
                <View style={styles.addrTags}>
                  {a.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>✓ DEFAULT</Text>
                    </View>
                  ) : null}
                  <Text style={styles.addrLabel}>{a.label}</Text>
                </View>
                {/* TODO: edit this address */}
                <Pressable hitSlop={8}>
                  <Text style={styles.pencil}>✎</Text>
                </Pressable>
              </View>
              <Text style={styles.addrName}>{owner}</Text>
              <Text style={styles.addrLine}>{a.line1}</Text>
              <Text style={styles.addrLine}>{a.line2}</Text>
            </Pressable>
          );
        })}

        {/* Courier */}
        <Text style={[styles.section, styles.courierHead]}>COURIER TIER</Text>
        {COURIERS.map(c => {
          const selected = c.id === courierId;
          return (
            <Pressable
              key={c.id}
              onPress={() => setCourierId(c.id)}
              style={[styles.courierCard, selected && styles.courierCardOn]}>
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected ? <Text style={styles.radioMark}>✓</Text> : null}
              </View>
              <View style={styles.courierBody}>
                <Text style={styles.courierName}>{c.name}</Text>
                <Text style={styles.courierNote}>{c.note}</Text>
              </View>
              <Text style={styles.courierPrice}>{c.price === 0 ? 'FREE' : money(c.price)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Sticky bottom bar */}
      <View style={styles.bar}>
        <View style={styles.barRow}>
          <View style={styles.barLeft}>
            <Text style={styles.barLabel}>TOTAL CHECKOUT</Text>
            <View style={styles.itemsPill}>
              <Text style={styles.itemsText}>{count} {count === 1 ? 'item' : 'items'}</Text>
            </View>
          </View>
          <View style={styles.barRight}>
            {discount > 0 ? (
              <Text style={styles.oldTotal}>{money(subtotal + courier.price)}</Text>
            ) : null}
            <Text style={styles.total}>{loading ? '…' : money(total)}</Text>
          </View>
        </View>
        {error ? (
          <Pressable onPress={reload} hitSlop={8}>
            <Text style={styles.errorText}>{error} Tap to retry.</Text>
          </Pressable>
        ) : null}
        {!loading && !error && count === 0 ? (
          <Text style={styles.errorText}>Your bag is empty.</Text>
        ) : null}
        <Pressable
          onPress={next}
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.continueBtn,
            (pressed || !canContinue) && styles.pressed,
          ]}>
          <Text style={styles.continueText}>CONTINUE TO PAYMENT  →</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  scroll: { paddingHorizontal: 14, paddingBottom: 20 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  back: { width: 28, height: 28, justifyContent: 'center' },
  backText: { fontSize: 26, lineHeight: 28, color: INK },
  headerTitle: { flex: 1, marginLeft: 6 },
  title: { fontSize: 14, fontWeight: '800', letterSpacing: 1.6, color: INK },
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

  stepper: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 4,
  },
  stepLine: {
    position: 'absolute',
    left: 52,
    right: 52,
    top: 26,
    height: 1,
    backgroundColor: LINE,
  },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stepItem: { alignItems: 'center', width: 64 },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ECE7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotOn: { backgroundColor: INK },
  stepNum: { fontSize: 9, fontWeight: '800', color: MUTED },
  stepNumOn: { color: WHITE },
  stepLabel: { fontSize: 7, letterSpacing: 1, color: MUTED, marginTop: 6 },
  stepLabelOn: { color: INK, fontWeight: '700' },

  contact: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginTop: 12,
  },
  contactBody: { flex: 1 },
  kicker: { fontSize: 7, letterSpacing: 1.2, color: MUTED },
  contactLine: { fontSize: 11, fontWeight: '700', color: INK, marginTop: 5 },
  contactPhone: { fontSize: 9, fontWeight: '400', color: MUTED },
  editBtn: {
    backgroundColor: '#F1EDE4',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginLeft: 8,
  },
  editText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: INK },

  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  section: { fontSize: 13, fontWeight: '800', letterSpacing: 1, color: INK },
  newAddr: { fontSize: 8, fontWeight: '800', letterSpacing: 0.8, color: INK },

  addrCard: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginBottom: 10,
  },
  addrCardOn: { borderColor: INK },
  addrTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addrTags: { flexDirection: 'row', alignItems: 'center' },
  defaultBadge: {
    backgroundColor: INK,
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginRight: 8,
  },
  defaultText: { fontSize: 7, fontWeight: '800', letterSpacing: 0.8, color: WHITE },
  addrLabel: { fontSize: 8, letterSpacing: 1, color: MUTED },
  pencil: { fontSize: 14, color: MUTED },
  addrName: { fontSize: 16, fontWeight: '800', color: INK, marginTop: 14, marginBottom: 8 },
  addrLine: { fontSize: 10, lineHeight: 17, color: '#3A3632' },

  courierHead: { marginTop: 16, marginBottom: 10 },
  courierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginBottom: 10,
  },
  courierCardOn: { borderColor: INK },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ECE7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: INK },
  radioMark: { fontSize: 10, fontWeight: '800', color: WHITE },
  courierBody: { flex: 1, marginLeft: 12 },
  courierName: { fontSize: 11, fontWeight: '800', color: INK },
  courierNote: { fontSize: 8, color: MUTED, marginTop: 3 },
  courierPrice: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6, color: INK },

  bar: {
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  barRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  barLeft: { flexDirection: 'row', alignItems: 'center' },
  barLabel: { fontSize: 7, letterSpacing: 1, color: MUTED },
  itemsPill: {
    backgroundColor: '#ECE7DC',
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginLeft: 6,
  },
  itemsText: { fontSize: 7, fontWeight: '700', color: MUTED },
  barRight: { flexDirection: 'row', alignItems: 'baseline' },
  oldTotal: { fontSize: 8, color: MUTED, textDecorationLine: 'line-through', marginRight: 6 },
  total: { fontSize: 18, fontWeight: '800', color: INK },
  errorText: { fontSize: 9, color: '#B3261E', textAlign: 'center', marginBottom: 8 },
  continueBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueText: { color: WHITE, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
});