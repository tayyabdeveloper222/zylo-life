import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileTopBar from '../components/ProfileTopBar';
import Icon from '../components/Icon';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

const SUPPORT_EMAIL = 'concierge@zylo-life.com'; // TODO: confirm the real support address

type Faq = { key: string; q: string; a: string };

// TODO: replace the answers with your real policy text.
const FAQS: Faq[] = [
  {
    key: 'shipping',
    q: 'Shipping & Delivery',
    a: 'Orders are dispatched within 24 hours. Express delivery takes 2 to 4 working days across India.',
  },
  {
    key: 'returns',
    q: 'Returns & Exchanges',
    a: 'You can return or exchange unworn pieces within 30 days of delivery, with the tags attached.',
  },
  {
    key: 'cancel',
    q: 'Order Cancellation',
    a: 'You can cancel an order from My Orders until it has been dispatched. Refunds go back to the original payment method.',
  },
];

export default function HelpSupportScreen() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="Help & Support" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text style={styles.section}>QUICK ANSWERS</Text>
        <View style={styles.card}>
          {FAQS.map((f, i) => {
            const isOpen = open === f.key;
            return (
              <View key={f.key} style={i < FAQS.length - 1 && styles.rowDivider}>
                <Pressable
                  style={styles.row}
                  onPress={() => setOpen(isOpen ? null : f.key)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}>
                  <Text style={styles.rowText}>{f.q}</Text>
                  <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={MUTED} />
                </Pressable>
                {isOpen ? <Text style={styles.answer}>{f.a}</Text> : null}
              </View>
            );
          })}
        </View>

        <Text style={[styles.section, styles.sectionGap]}>CONTACT CONCIERGE</Text>
        <View style={styles.card}>
          {/* TODO: open the live-chat screen or widget. */}
          <Pressable style={[styles.row, styles.rowDivider]} onPress={() => {}}>
            <View style={styles.rowLeft}>
              <Icon name="message-square" size={16} color={INK} />
              <Text style={styles.rowTextGap}>Live Chat</Text>
            </View>
            <Icon name="chevron-right" size={18} color={MUTED} />
          </Pressable>
          <Pressable style={styles.row} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>
            <View style={styles.rowLeft}>
              <Icon name="mail" size={16} color={INK} />
              <Text style={styles.rowTextGap} numberOfLines={1}>
                Email Support ({SUPPORT_EMAIL})
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={MUTED} />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },

  section: { fontSize: 9, fontWeight: '700', letterSpacing: 1.2, color: MUTED, marginBottom: 10 },
  sectionGap: { marginTop: 24 },

  card: { backgroundColor: WHITE, borderRadius: 16, borderWidth: 1, borderColor: LINE },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E4DFD5' },
  rowLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  rowText: { fontSize: 13, fontWeight: '600', color: INK },
  rowTextGap: { flex: 1, fontSize: 13, fontWeight: '600', color: INK, marginLeft: 12 },
  answer: { fontSize: 11, lineHeight: 17, color: MUTED, paddingHorizontal: 16, paddingBottom: 15 },
});