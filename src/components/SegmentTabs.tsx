import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const INK = '#000000';
const WHITE = '#FFFFFF';
const MUTED = '#8A8580';

export type SegmentTab = { key: string; label: string };

type Props = {
  tabs: SegmentTab[];
  value: string; // the key of the selected tab
  onChange: (key: string) => void;
};

// Shared pill tabs (e.g. "Active (3)" | "Past"). The page decides what each tab shows.
export default function SegmentTabs({ tabs, value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {tabs.map(t => {
        const on = t.key === value;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.tab, on && styles.tabOn]}>
            <Text style={[styles.text, on && styles.textOn]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: '#F1ECE0',
    borderRadius: 14,
    padding: 4,
  },
  tab: { flex: 1, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: INK },
  text: { fontSize: 12, fontWeight: '700', color: MUTED },
  textOn: { color: WHITE },
});