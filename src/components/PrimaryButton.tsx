import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

const INK = '#000000';
const WHITE = '#FFFFFF';

type Props = { label: string; onPress: () => void; loading?: boolean };

// The full-width black pill button used at the bottom of the profile pages.
export default function PrimaryButton({ label, onPress, loading }: Props) {
  return (
    <Pressable
      disabled={loading}
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.btn, (pressed || loading) && styles.pressed]}>
      {loading ? <ActivityIndicator color={WHITE} /> : <Text style={styles.text}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  text: { fontSize: 13, fontWeight: '800', color: WHITE },
});