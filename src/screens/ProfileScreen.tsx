import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ParamListBase, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import Icon from '../components/Icon';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';

const BG = '#FCF6E8';
const GOLD = '#EFBA5D';
const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';
const LINE = '#EDE7DA';
const RED = '#D6334A';

type Row = { key: string; label: string; icon: React.ComponentProps<typeof Icon>['name']; badge?: string };

// TODO: add badges (active orders, wishlist count) when those APIs exist.
const ROWS: Row[] = [
  { key: 'orders', label: 'My Orders', icon: 'package' },
  { key: 'wishlist', label: 'Saved Wishlist', icon: 'heart' },
  { key: 'addresses', label: 'Shipping Addresses', icon: 'map-pin' },
  { key: 'payments', label: 'Payment Methods', icon: 'credit-card' },
  { key: 'notifications', label: 'Notifications', icon: 'bell' },
  { key: 'help', label: 'Help & Support', icon: 'help-circle' },
];

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('') || '?';
}

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { user, signOut: markLoggedOut } = useAuth();
  const displayName = user?.name?.trim() || 'Zylo Member';
  const { count } = useCart();

  // Row key -> screen name registered in RootStack.
  const TARGETS: Record<string, string> = {
    orders: 'MyOrders',
    wishlist: 'Wishlist',
    addresses: 'ShippingAddresses',
    payments: 'PaymentMethods',
    notifications: 'Notifications',
    help: 'HelpSupport',
  };

  const openRow = (key: string) => {
    const target = TARGETS[key];
    if (target) {
      navigation.navigate(target);
    }
  };

  const signOut = () => {
    // The Account tab swaps back to the Login page by itself.
    markLoggedOut();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.logo}>ZYLO LIFE</Text>
        <View style={styles.topIcons}>
          <Pressable
            hitSlop={10}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Wishlist"
            onPress={() => navigation.navigate('Wishlist')}>
            <Icon name="heart" size={22} color={INK} />
          </Pressable>
          <Pressable
            hitSlop={10}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Shopping bag"
            onPress={() => navigation.navigate('Cart')}>
            <Icon name="shopping-bag" size={22} color={INK} />
            {count > 0 ? (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{count}</Text>
              </View>
            ) : null}
          </Pressable>
          <View style={styles.topAvatar}>
            <Icon name="user" size={15} color={WHITE} />
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Identity */}
        <View style={styles.identity}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(displayName)}</Text>
            </View>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
          {user?.phone ? <Text style={styles.email}>{user.phone}</Text> : null}
          <Pressable
            onPress={() => navigation.navigate('EditProfile')}
            style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}>
            <Text style={styles.editText}>EDIT PROFILE</Text>
          </Pressable>
        </View>

        {/* Menu card */}
        <View style={styles.card}>
          {ROWS.map((row, i) => (
            <Pressable
              key={row.key}
              onPress={() => openRow(row.key)}
              style={({ pressed }) => [
                styles.row,
                i < ROWS.length - 1 && styles.rowDivider,
                pressed && styles.pressed,
              ]}>
              <View style={styles.rowIcon}>
                <Icon name={row.icon} size={18} color={INK} />
              </View>
              <Text style={styles.rowLabel}>{row.label}</Text>
              {row.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{row.badge}</Text>
                </View>
              ) : null}
              <Icon name="chevron-right" size={18} color={MUTED} />
            </Pressable>
          ))}
        </View>

        {/* Sign out */}
        <Pressable
          onPress={signOut}
          style={({ pressed }) => [styles.card, styles.signOut, pressed && styles.pressed]}>
          <View style={styles.rowIcon}>
            <Icon name="log-out" size={18} color={RED} />
          </View>
          <Text style={[styles.rowLabel, { color: RED }]}>Sign Out</Text>
          <Icon name="chevron-right" size={18} color={RED} />
        </Pressable>

        <Text style={styles.version}>ZYLO LIFE • V2.4</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  pressed: { opacity: 0.7 },
  scroll: { paddingHorizontal: 16, paddingBottom: 28 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  logo: { fontSize: 14, fontWeight: '800', letterSpacing: 3, color: INK },
  topIcons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { marginLeft: 18 },
  countBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontSize: 9, color: WHITE, fontWeight: '800' },
  topAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 18,
  },

  identity: { alignItems: 'center', paddingTop: 20, paddingBottom: 22 },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: INK, letterSpacing: 1 },
  name: { fontSize: 20, fontWeight: '800', color: INK, marginTop: 12 },
  email: { fontSize: 10, color: MUTED, marginTop: 4 },
  editBtn: {
    backgroundColor: WHITE,
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  editText: { fontSize: 8, fontWeight: '700', letterSpacing: 1, color: INK },

  card: {
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: LINE,
    paddingHorizontal: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', height: 52 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: LINE },
  rowIcon: { width: 24, alignItems: 'flex-start' },
  rowLabel: { flex: 1, fontSize: 12, fontWeight: '600', color: INK, marginLeft: 6 },
  badge: {
    backgroundColor: '#F1EDE4',
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginRight: 10,
  },
  badgeText: { fontSize: 8, color: MUTED, fontWeight: '600' },

  signOut: { flexDirection: 'row', alignItems: 'center', height: 52, marginTop: 14 },
  version: {
    textAlign: 'center',
    fontSize: 8,
    letterSpacing: 1.4,
    color: MUTED,
    marginTop: 26,
  },
});