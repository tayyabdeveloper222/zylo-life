import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileTopBar from '../components/ProfileTopBar';
import PrimaryButton from '../components/PrimaryButton';
import Icon from '../components/Icon';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

type Card = { id: string; brand: string; last4: string; expires: string; isDefault?: boolean };

// TODO: replace with the saved-cards API. Only the brand, last 4 digits and expiry are ever shown.
const INITIAL: Card[] = [
  { id: '1', brand: 'Visa', last4: '4242', expires: '08/27', isDefault: true },
  { id: '2', brand: 'Mastercard', last4: '8819', expires: '11/26' },
];

export default function PaymentMethodsScreen() {
  const [cards, setCards] = useState<Card[]>(INITIAL);

  // TODO: call the remove-card API first, then update the list.
  const remove = (id: string) => setCards(list => list.filter(c => c.id !== id));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="Payment Methods" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {cards.map(c => (
          <View key={c.id} style={styles.card}>
            <View style={styles.icon}>
              <Icon name="credit-card" size={16} color={INK} />
            </View>
            <View style={styles.body}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>
                  {c.brand} •••• {c.last4}
                </Text>
                {c.isDefault ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Default</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.expires}>Expires {c.expires}</Text>
            </View>
            <Pressable onPress={() => remove(c.id)} hitSlop={8}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
        ))}

        {cards.length === 0 ? <Text style={styles.empty}>No saved payment methods.</Text> : null}
      </ScrollView>

      <View style={styles.footer}>
        {/* TODO: open the add-card flow. */}
        <PrimaryButton label="+ Add Payment Method" onPress={() => {}} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 20 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    padding: 14,
    marginBottom: 12,
  },
  icon: {
    width: 44,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, marginLeft: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  title: { fontSize: 13, fontWeight: '800', color: INK },
  badge: { backgroundColor: '#EFEBE2', borderRadius: 8, paddingVertical: 3, paddingHorizontal: 7, marginLeft: 8 },
  badgeText: { fontSize: 8, fontWeight: '800', color: MUTED },
  expires: { fontSize: 10, color: MUTED, marginTop: 4 },
  remove: { fontSize: 10, color: MUTED },
  empty: { fontSize: 12, color: MUTED, textAlign: 'center', marginTop: 40 },

  footer: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 },
});