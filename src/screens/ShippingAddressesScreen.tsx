import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import ProfileTopBar from '../components/ProfileTopBar';
import PrimaryButton from '../components/PrimaryButton';

const BG = '#FCF6E8';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';

type Address = { id: string; label: string; isDefault?: boolean; lines: string[] };

// TODO: replace with the addresses API.
const ADDRESSES: Address[] = [
  {
    id: '1',
    label: 'Home',
    isDefault: true,
    lines: ['24 MG Road, Sector 14', 'Gurugram, Haryana 122001, India'],
  },
  {
    id: '2',
    label: 'Studio / Work',
    lines: ['12 Connaught Place', 'New Delhi 110001, India'],
  },
];

export default function ShippingAddressesScreen() {
  const { user } = useAuth();
  const owner = user?.name?.trim() || 'Zylo Member';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ProfileTopBar title="Shipping Addresses" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {ADDRESSES.map(a => (
          <View key={a.id} style={styles.card}>
            <View style={styles.head}>
              <View style={styles.titleRow}>
                <Text style={styles.label}>{a.label}</Text>
                {a.isDefault ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Default</Text>
                  </View>
                ) : null}
              </View>
              {/* TODO: open the edit-address form. */}
              <Pressable hitSlop={8}>
                <Text style={styles.edit}>Edit</Text>
              </Pressable>
            </View>
            {a.isDefault ? <Text style={styles.owner}>{owner}</Text> : null}
            {a.lines.map(l => (
              <Text key={l} style={styles.line}>
                {l}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        {/* TODO: open the add-address form. */}
        <PrimaryButton label="+ Add New Address" onPress={() => {}} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  scroll: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 20 },

  card: {
    backgroundColor: WHITE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LINE,
    padding: 16,
    marginBottom: 12,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 15, fontWeight: '800', color: INK },
  badge: { backgroundColor: INK, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8, marginLeft: 8 },
  badgeText: { fontSize: 8, fontWeight: '800', color: WHITE },
  edit: { fontSize: 11, color: MUTED },
  owner: { fontSize: 12, fontWeight: '700', color: INK, marginTop: 12 },
  line: { fontSize: 11, lineHeight: 18, color: MUTED, marginTop: 2 },

  footer: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 },
});