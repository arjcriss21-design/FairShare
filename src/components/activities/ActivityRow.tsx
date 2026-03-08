import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { theme, CATEGORIES } from '@/config/theme';
import type { ThemeColors, CategoryKey } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { formatCents } from '@/utils/currency';
import type { ActivityItem, CurrencyCode } from '@/types/models';

interface ActivityRowProps {
  activity: ActivityItem;
  onPress: () => void;
}

function getActivityIcon(type: string, metadata: Record<string, any>): string {
  switch (type) {
    case 'expense_added': {
      const cat = metadata?.category as CategoryKey;
      return CATEGORIES[cat]?.emoji ?? '💰';
    }
    case 'expense_edited':
      return '✏️';
    case 'expense_deleted':
      return '🗑️';
    case 'settlement':
      return '💸';
    case 'member_joined':
      return '👋';
    case 'member_left':
      return '👋';
    case 'comment_added':
      return '💬';
    case 'reminder_sent':
      return '🔔';
    default:
      return '📋';
  }
}

function getActivityText(activity: ActivityItem): string {
  const { type, actorName, metadata } = activity;
  const desc = metadata?.description ?? '';
  const currency = (metadata?.currency ?? 'USD') as CurrencyCode;

  switch (type) {
    case 'expense_added':
      return `${actorName} added ${formatCents(metadata?.amount ?? 0, currency)} for "${desc}"`;
    case 'expense_edited': {
      const oldAmt = formatCents(metadata?.old_amount ?? 0, currency);
      const newAmt = formatCents(metadata?.new_amount ?? 0, currency);
      return `${actorName} edited "${desc}" · ${oldAmt} → ${newAmt}`;
    }
    case 'expense_deleted':
      return `${actorName} deleted "${desc}"`;
    case 'settlement':
      return `${actorName} settled ${formatCents(metadata?.amount ?? 0, currency)} with ${metadata?.to_name ?? 'someone'}`;
    case 'member_joined':
      return `${actorName} joined`;
    case 'member_left':
      return `${actorName} left`;
    case 'comment_added':
      return `${actorName} commented on "${desc}"`;
    case 'reminder_sent':
      return `${actorName} reminded ${metadata?.to_name ?? 'someone'}`;
    default:
      return `${actorName} performed an action`;
  }
}

export function ActivityRow({ activity, onPress }: ActivityRowProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  const icon = getActivityIcon(activity.type, activity.metadata);
  const text = getActivityText(activity);
  const timeAgo = formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true });

  return (
    <Pressable onPress={onPress} style={styles.container}>
      {/* Icon */}
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{icon}</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.text} numberOfLines={2}>
          {text}
        </Text>
        <View style={styles.metaRow}>
          {/* Group badge */}
          <View style={styles.groupBadge}>
            <Text style={styles.groupEmoji}>{activity.groupEmoji}</Text>
            <Text style={styles.groupName} numberOfLines={1}>
              {activity.groupName}
            </Text>
          </View>
        </View>
      </View>

      {/* Timestamp */}
      <Text style={styles.time}>{timeAgo}</Text>
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    iconContainer: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceHover,
      alignItems: 'center',
      justifyContent: 'center',
    },
    icon: {
      fontSize: 18,
    },
    content: {
      flex: 1,
      gap: 4,
    },
    text: {
      ...theme.text.bodySmall,
      color: colors.text.primary,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    groupBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceHover,
      borderRadius: theme.radius.full,
      paddingHorizontal: 8,
      paddingVertical: 2,
      gap: 4,
    },
    groupEmoji: {
      fontSize: 11,
    },
    groupName: {
      ...theme.text.caption,
      color: colors.text.tertiary,
      maxWidth: 120,
    },
    time: {
      ...theme.text.caption,
      color: colors.text.tertiary,
      marginTop: 2,
    },
  });

export default ActivityRow;
