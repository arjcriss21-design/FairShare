import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { formatCents } from '@/utils/currency';
import type { Group, CurrencyCode } from '@/types/models';

interface GroupCardProps {
  group: Group;
  balance?: number; // cents: positive = owed to you, negative = you owe
  onPress: () => void;
}

export function GroupCard({ group, balance = 0, onPress }: GroupCardProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const balanceColor = balance > 0
    ? theme.colors.money.positive
    : balance < 0
    ? theme.colors.money.negative
    : theme.colors.money.neutral;

  const balanceLabel = balance > 0
    ? `you are owed ${formatCents(balance, group.currency)}`
    : balance < 0
    ? `you owe ${formatCents(Math.abs(balance), group.currency)}`
    : 'settled up';

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.emojiContainer}>
          <Text style={styles.emoji}>{group.emoji}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{group.name}</Text>
          <Text style={styles.memberCount}>
            {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
          </Text>
        </View>

        <View style={styles.balanceContainer}>
          <Text style={[styles.balanceAmount, { color: balanceColor }]}>
            {balance !== 0 ? formatCents(Math.abs(balance), group.currency) : '--'}
          </Text>
          <Text style={[styles.balanceLabel, { color: balanceColor }]} numberOfLines={1}>
            {balanceLabel}
          </Text>
        </View>
      </View>

      {group.members.length > 0 && (
        <View style={styles.avatarRow}>
          {group.members.slice(0, 5).map((member, index) => (
            <View key={member.userId} style={[styles.avatarWrap, { marginLeft: index > 0 ? -8 : 0 }]}>
              <Avatar name={member.displayName} uri={member.avatarUrl} size="xs" />
            </View>
          ))}
          {group.members.length > 5 && (
            <Text style={styles.moreMembers}>+{group.members.length - 5}</Text>
          )}
        </View>
      )}
    </Card>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    marginBottom: theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emojiContainer: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 22,
  },
  info: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  name: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  memberCount: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    ...theme.text.amountSmall,
  },
  balanceLabel: {
    ...theme.text.caption,
    marginTop: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  avatarWrap: {
    borderWidth: 2,
    borderColor: colors.surface,
    borderRadius: 14,
  },
  moreMembers: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginLeft: theme.spacing.sm,
  },
});
