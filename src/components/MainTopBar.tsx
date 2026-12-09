import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ParamListBase, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from './Icon';
import { useAuth } from '../auth/AuthContext';
import { countCartItems } from '../api/cartApi';

import { INK, WHITE } from '../theme/colors';

type Props = {
  /** Set this to show your own bag number; otherwise the bag count is loaded from the server. */
  count?: number;
};

// Pulls the first number out of the "Count Cart Items" answer ({count: 3}, 3, {total: 3} ...).
const numberFrom = (data: unknown): number => {
  if (typeof data === 'number') {
    return data;
  }
  if (typeof data === 'string' && data.trim() !== '' && !Number.isNaN(Number(data))) {
    return Number(data);
  }
  if (data && typeof data === 'object') {
    for (const v of Object.values(data as Record<string, unknown>)) {
      const n = numberFrom(v);
      if (n > 0) {
        return n;
      }
    }
  }
  return 0;
};

// Shared top bar: ZYLO LIFE logo, wishlist, bag (with count) and account.
// Use it at the top of any page:   <MainTopBar />
export default function MainTopBar({ count }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { accessToken } = useAuth();
  const [serverCount, setServerCount] = useState(0);

  const goToTab = (screen: string) => navigation.navigate('Tabs', { screen } as never);

  useFocusEffect(
    useCallback(() => {
      if (count !== undefined) {
        return undefined;
      }
      if (!accessToken) {
        setServerCount(0);
        return undefined;
      }
      let alive = true;
      countCartItems(accessToken)
        .then(data => {
          if (alive) {
            setServerCount(numberFrom(data));
          }
        })
        .catch(() => {
          // The bar still works without the number.
        });
      return () => {
        alive = false;
      };
    }, [accessToken, count]),
  );

  const bag = count !== undefined ? count : serverCount;

  return (
    <View style={styles.topBar}>
      <Text style={styles.logo}>ZYLO LIFE</Text>
      <View style={styles.topIcons}>
        <Pressable onPress={() => goToTab('Wishlist')} hitSlop={10} style={styles.iconBtn}>
          <Icon name="heart" size={22} color={INK} />
        </Pressable>
        <Pressable onPress={() => goToTab('Cart')} hitSlop={10} style={styles.iconBtn}>
          <Icon name="shopping-bag" size={22} color={INK} />
          {bag > 0 ? (
            <View style={styles.bagBadge}>
              <Text style={styles.bagBadgeText}>{bag}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable onPress={() => goToTab('Account')} hitSlop={10} style={styles.topAvatar}>
          <Icon name="user" size={15} color={WHITE} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  bagBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bagBadgeText: { fontSize: 9, fontWeight: '800', color: WHITE },
  topAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 18,
  },
});