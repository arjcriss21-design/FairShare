import React from 'react';
import { ScrollView, Text, Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import type { Group } from '@/types/models';

interface GroupFilterBarProps {
  groups: Group[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
}

export function GroupFilterBar({ groups, selectedGroupId, onSelectGroup }: GroupFilterBarProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const handlePress = (groupId: string | null) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelectGroup(groupId);
  };

  const isAllSelected = selectedGroupId === null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.scrollView}
    >
      {/* "All Groups" pill */}
      <Pressable
        onPress={() => handlePress(null)}
        style={[styles.pill, isAllSelected && styles.pillSelected]}
      >
        <Text style={[styles.pillText, isAllSelected && styles.pillTextSelected]}>
          All Groups
        </Text>
      </Pressable>

      {/* One pill per group */}
      {groups.map((group) => {
        const isSelected = selectedGroupId === group.id;
        return (
          <Pressable
            key={group.id}
            onPress={() => handlePress(group.id)}
            style={[styles.pill, isSelected && styles.pillSelected]}
          >
            <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
              {group.emoji} {group.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scrollView: {
      flexGrow: 0,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.sm,
    },
    pill: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pillSelected: {
      backgroundColor: theme.colors.brand.primary,
      borderColor: theme.colors.brand.primary,
    },
    pillText: {
      ...theme.text.bodySmall,
      fontFamily: theme.fonts.bodyMedium,
      color: colors.text.secondary,
    },
    pillTextSelected: {
      color: theme.colors.white,
    },
  });

export default GroupFilterBar;
