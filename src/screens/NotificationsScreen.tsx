import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileTopBar from '../components/ProfileTopBar';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

type Pref = { key: string; title: string; sub: string };

const PREFS: Pref[] = [
  { key: 'orders', title: 'Order Updates', sub: 'Shipping and delivery status' },
  { key: 'arrivals', title: 'New Arrivals & Drops', sub: 'Seasonal collections and limited pieces' },
  { key: 'offers', title: 'Exclusive Offers', sub: 'Private sales and member invitations' },
];

export default function NotificationsScreen() {
  // TODO: load the saved choices from the API and save every change.
  const [on, setOn] = useState<Record<string, boolean>>({ orders: true, arrivals: true, offers: false });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="Notifications" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          {PREFS.map((p, i) => (
            <View key={p.key} style={[styles.row, i < PREFS.length - 1 && styles.rowDivider]}>
              <View style={styles.text}>
                <Text style={styles.title}>{p.title}</Text>
                <Text style={styles.sub}>{p.sub}</Text>
              </View>
              <Switch
                value={!!on[p.key]}
                onValueChange={v => setOn(s => ({ ...s, [p.key]: v }))}
                trackColor={{ false: '#E4DFD5', true: INK }}
                thumbColor={WHITE}
                accessibilityLabel={p.title}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },

  card: { backgroundColor: WHITE, borderRadius: 16, borderWidth: 1, borderColor: LINE },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#E4DFD5' },
  text: { flex: 1, paddingRight: 12 },
  title: { fontSize: 13, fontWeight: '700', color: INK },
  sub: { fontSize: 10, color: MUTED, marginTop: 4 },
});