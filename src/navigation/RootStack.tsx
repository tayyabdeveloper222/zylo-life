import React from 'react';
import { NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Tabs, { TabParamList } from './Tabs';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import SignUpScreen from '../screens/SignUpScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import PaymentScreen from '../screens/PaymentScreen';
import OrderReviewScreen from '../screens/OrderReviewScreen';
import OrderConfirmationScreen from '../screens/OrderConfirmationScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import VerifyOtpScreen from '../screens/VerifyOtpScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import MyOrdersScreen from '../screens/MyOrderScreen';
import ShippingAddressesScreen from '../screens/ShippingAddressesScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import OrderTrackingScreen from '../screens/OrderTrackingScreen';
import { Order } from '../cart/orderTypes';

export type RootStackParamList = {
  // Lets you write: navigation.navigate('Tabs', { screen: 'Shop', params: { q: 'coat' } })
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  ProductDetail: { productId?: string } | undefined;
  SignUp: undefined;
  Checkout: undefined;
  Payment: undefined;
  OrderReview: undefined;
  OrderConfirmation: { order: Order };
  OrderTracking: { order: Order };

  // Reset-password flow (3 steps)
  ForgotPassword: { email?: string } | undefined;
  VerifyOtp: { email: string };
  ResetPassword: { email: string; otp: string };

  // Pages opened from the Profile page
  EditProfile: undefined;
  MyOrders: undefined;
  ShippingAddresses: undefined;
  PaymentMethods: undefined;
  Notifications: undefined;
  HelpSupport: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const BG = '#FCF6E8';

// Screens registered here sit ABOVE the tab bar, so the tabs are hidden on
// product detail and the whole checkout flow. Only `Tabs` shows the bar.
export default function RootStack() {
  return (
    <Stack.Navigator
      initialRouteName="Tabs"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: BG },
      }}>
      {/* Main app: bottom tabs visible */}
      <Stack.Screen name="Tabs" component={Tabs} />

      {/* Focused screens: no tab bar */}
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />

      {/* Checkout flow: no tab bar */}
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen name="OrderReview" component={OrderReviewScreen} />
      <Stack.Screen
        name="OrderConfirmation"
        component={OrderConfirmationScreen}
        options={{ gestureEnabled: false, animation: 'fade' }} // no swipe back into payment
      />
      <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />

      {/* Reset-password flow: no tab bar */}
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />

      {/* Profile pages: no tab bar */}
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="MyOrders" component={MyOrdersScreen} />
      <Stack.Screen name="ShippingAddresses" component={ShippingAddressesScreen} />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
    </Stack.Navigator>
  );
}