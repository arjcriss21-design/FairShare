import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme, CATEGORIES, type CategoryKey } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';

interface CategoryIconProps {
  category: CategoryKey;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: { container: 32, emoji: 16 },
  md: { container: 40, emoji: 20 },
  lg: { container: 52, emoji: 28 },
};

export function CategoryIcon({ category, size = 'md' }: CategoryIconProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  const config = CATEGORIES[category] ?? CATEGORIES.other;
  const s = sizeMap[size];

  return (
    <View style={[styles.container, { width: s.container, height: s.container, borderRadius: s.container / 2 }]}>
      <Text style={{ fontSize: s.emoji }}>{config.emoji}</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
