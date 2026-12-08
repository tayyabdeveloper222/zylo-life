import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileTopBar from '../components/ProfileTopBar';
import SegmentTabs from '../components/SegmentTabs';

const BG = '#FCF6E8';
const GOLD_DARK = '#B8801F';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

type Status = 'In Transit' | 'Preparing' | 'Delivered';
type Order = { id: string; number: string; date: string; total: number; status: Status };

// TODO: replace with the orders API (one list; "active" = not delivered yet).
const ORDERS: Order[] = [
  { id: '1', number: '#ZL-8492', date: 'Dec 01, 2026', total: 56499, status: 'In Transit' },
  { id: '2', number: '#ZL-8451', date: 'Nov 28, 2026', total: 18499, status: 'Preparing' },
  { id: '3', number: '#ZL-8390', date: 'Nov 12, 2026', total: 34999, status: 'Delivered' },
];

const STATUS_STYLE: Record<Status, { bg: string; fg: string }> = {
  'In Transit': { bg: '#FBF1DC', fg: GOLD_DARK },
  Preparing: { bg: '#EFEBE2', fg: MUTED },
  Delivered: { bg: INK, fg: WHITE },
};

// Rs. 12,34,567 (Indian digit grouping)
const money = (n: number) => {
  const s = String(Math.round(n));
  const grouped =
    s.length <= 3 ? s : `${s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${s.slice(-3)}`;
  return `Rs. ${grouped}`;
};

export default function MyOrdersScreen() {
  const [tab, setTab] = useState<'active' | 'past'>('active');

  const active = ORDERS.filter(o => o.status !== 'Delivered');
  const past = ORDERS.filter(o => o.status === 'Delivered');
  const list = tab === 'active' ? active : past;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="My Orders" />
      <View style={styles.tabs}>
        <SegmentTabs
          tabs={[
            { key: 'active', label: `Active (${active.length})` },
            { key: 'past', label: 'Past' },
          ]}
          value={tab}
          onChange={k => setTab(k as 'active' | 'past')}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {list.map(o => {
          const st = STATUS_STYLE[o.status];
          return (
            <View key={o.id} style={styles.card}>
              <View style={styles.top}>
                <View>
                  <Text style={styles.number}>{o.number}</Text>
                  <Text style={styles.date}>{o.date}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: st.bg }]}>
                  <Text style={[styles.pillText, { color: st.fg }]}>{o.status}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.bottom}>
                <View>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.total}>{money(o.total)}</Text>
                </View>
                {/* TODO: open the order details page. */}
                <Pressable hitSlop={8}>
                  <Text style={styles.link}>View Details →</Text>
                </Pressable>
              </View>
            </View>
          );
        })}

        {list.length === 0 ? (
          <Text style={styles.empty}>
            {tab === 'active' ? 'You have no active orders.' : 'No past orders yet.'}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  tabs: { paddingHorizontal: 18, marginTop: 4 },
  scroll: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 24 },

  card: {
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    padding: 16,
    marginBottom: 12,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  number: { fontSize: 15, fontWeight: '800', color: INK },
  date: { fontSize: 10, color: MUTED, marginTop: 5 },
  pill: { borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 },
  pillText: { fontSize: 9, fontWeight: '800' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#D8D0C0', marginVertical: 14 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  totalLabel: { fontSize: 9, color: MUTED },
  total: { fontSize: 14, fontWeight: '800', color: INK, marginTop: 4 },
  link: { fontSize: 11, fontWeight: '700', color: INK },
  empty: { fontSize: 12, color: MUTED, textAlign: 'center', marginTop: 40 },
});