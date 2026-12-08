import React, { useEffect, useRef } from 'react';
import {
  Animated,
  ImageBackground,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = { onEnter: () => void };

export default function SplashScreen({ onEnter }: Props) {
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 900,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  return (
    <ImageBackground
      source={require('../../assets/images/splash-screen.png')}
      style={styles.bg}
      resizeMode="cover">
      {/* Soft cream wash so the text stays easy to read */}
      <View style={styles.wash} />

      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.container, { opacity: fade }]}>
          <View style={styles.spaceTop} />

          {/* Brand block */}
          <View style={styles.center}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoZ}>Z</Text>
            </View>
            <Text style={styles.title}>ZYLO LIFE</Text>
            <Text style={styles.subtitle}>MODERN STUDIO</Text>
          </View>

          <View style={styles.spaceBottom} />

          {/* Bottom block */}
          <View style={styles.bottom}>
            <Pressable
              onPress={onEnter}
              style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              <Text style={styles.buttonText}>ENTER STUDIO</Text>
              <Text style={styles.arrow}>→</Text>
            </Pressable>
            <Text style={styles.cities}>PARIS • NEW YORK • MILAN</Text>
          </View>
        </Animated.View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const INK = '#111111';
const MUTED = '#6B6660';
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#F1EBDD' },
  wash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(252, 246, 232, 0.22)',
  },
  safe: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 18,
  },
  spaceTop: { flex: 6 },
  spaceBottom: { flex: 5 },

  center: { alignItems: 'center' },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(17, 17, 17, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  logoZ: { fontFamily: SERIF, fontSize: 22, fontStyle: 'italic', color: INK },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 9,
    color: INK,
    marginLeft: 9, // balances the trailing letter spacing so the text looks centred
  },
  subtitle: {
    fontSize: 9,
    letterSpacing: 3.5,
    color: INK,
    marginTop: 14,
    marginLeft: 3.5,
  },

  bottom: { alignItems: 'stretch' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#000000',
    borderRadius: 30,
    paddingVertical: 17,
    paddingHorizontal: 26,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  pressed: { opacity: 0.8 },
  buttonText: { fontSize: 11, fontWeight: '700', letterSpacing: 2, color: '#FFFFFF' },
  arrow: { fontSize: 16, color: '#FFFFFF' },
  cities: {
    fontSize: 8,
    letterSpacing: 2.5,
    color: MUTED,
    textAlign: 'center',
    marginTop: 18,
  },
});