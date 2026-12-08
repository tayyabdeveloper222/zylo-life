import React, { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from './Icon';

const INK = '#000000';

type Props = {
  title: string;
  onBack?: () => void; // default: go back one screen
  right?: ReactNode; // optional widget on the right (keeps the title centred)
};

// Shared top bar for every page opened from the Profile page:
// back arrow on the left, centred title, optional widget on the right.
export default function ProfileTopBar({ title, onBack, right }: Props) {
  const navigation = useNavigation();
  const goBack = onBack ?? (() => (navigation.canGoBack() ? navigation.goBack() : undefined));

  return (
    <View style={styles.bar}>
      <Pressable
        onPress={goBack}
        hitSlop={10}
        style={styles.side}
        accessibilityRole="button"
        accessibilityLabel="Go back">
        <Icon name="arrow-left" size={22} color={INK} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  side: { width: 44 },
  sideRight: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '800', color: INK },
});