import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import HomeScreen from '../screens/HomeScreen';
import ShopScreen from '../screens/ShopScreen';
import WishlistScreen from '../screens/WishlistScreen';
import CartScreen from '../screens/CartScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LoginScreen from '../screens/LoginScreen';
import Icon, { IconName } from '../components/Icon';
import { useAuth } from '../auth/AuthContext';

/* ------------------------------ Types ------------------------------ */
// `q` lets the Home search bar and categories open Shop with a search term.
export type TabParamList = {
  Home: undefined;
  Shop: { q?: string } | undefined;
  Wishlist: undefined;
  Cart: undefined;
  Account: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

/* ------------------------------ Theme ------------------------------ */
const INK = '#000000';
const MUTED = '#8A8580';
const WHITE = '#FFFFFF';
const LINE = '#E4DDD5';

// One real icon per tab (Feather set from @expo/vector-icons).
const TAB_ICONS: Record<keyof TabParamList, IconName> = {
  Home: 'home',
  Shop: 'grid',
  Wishlist: 'heart',
  Cart: 'shopping-bag',
  Account: 'user',
};

/* ------------------------------ Account ---------------------------- */
// Logged in -> Profile, otherwise -> Login.
function AccountGate() {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? <ProfileScreen /> : <LoginScreen />;
}

/* ------------------------------ Tabs ------------------------------- */
export default function Tabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: INK,
        tabBarInactiveTintColor: MUTED,
        tabBarStyle: styles.bar,
        tabBarLabel: route.name.toUpperCase(),
        tabBarLabelStyle: styles.label,
        tabBarIcon: ({ color, focused }) => (
          <Icon name={TAB_ICONS[route.name]} size={focused ? 22 : 21} color={color} />
        ),
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Wishlist" component={WishlistScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Account" component={AccountGate} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: WHITE,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: LINE,
  },
  label: { fontSize: 9, letterSpacing: 1, fontWeight: '600' },
});