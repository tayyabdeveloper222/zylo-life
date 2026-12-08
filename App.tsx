import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import SplashScreen from './src/screens/SplashScreen';
import RootStack from './src/navigation/RootStack';
import { CartProvider } from './src/cart/CartContext';
import { AuthProvider } from './src/auth/AuthContext';

export default function App() {
  const [showHome, setShowHome] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowHome(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark"/>
      {showHome ? (
        <AuthProvider>
          <CartProvider>
            <NavigationContainer>
              <RootStack />
            </NavigationContainer>
          </CartProvider>
        </AuthProvider>
      ) : (
        <SplashScreen onEnter={() => setShowHome(true)} />
      )}
    </SafeAreaProvider>
  );
}