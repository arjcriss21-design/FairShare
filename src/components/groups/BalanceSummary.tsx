import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Avatar } from '@/components/ui/Avatar';
import { formatCents } from '@/utils/currency';
import type { Balance, CurrencyCode } from '@/types/models';

interface BalanceSummaryProps {
  balances: Balance[];
  currency: CurrencyCode;
  currentUserId: string;
}

export function BalanceSummary({ balances, currency, currentUserId }: BalanceSummaryProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const userBalance = balances.find((b) => b.userId === currentUserId);
  const otherBalances = balances.filter((b) => b.userId !== currentUserId);

  const totalBalance = userBalance?.amount ?? 0;
  const balanceColor = totalBalance > 0
    ? theme.colors.money.positive
    : totalBalance < 0
    ? theme.colors.money.negative
    : theme.colors.money.neutral;

  return (
    <View style={styles.container}>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>
          {totalBalance > 0
            ? 'You are owed'
            : totalBalance < 0
            ? 'You owe'
            : 'All settled up'}
        </Text>
        {totalBalance !== 0 && (
          <Text style={[styles.totalAmount, { color: balanceColor }]}>
            {formatCents(Math.abs(totalBalance), currency)}
          </Text>
        )}
      </View>

      {otherBalances.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bubbleRow}>
          {otherBalances.map((b) => {
            const color = b.amount > 0
              ? theme.colors.money.positive
              : b.amount < 0
              ? theme.colors.money.negative
              : theme.colors.money.neutral;

            return (
              <View key={b.userId} style={styles.bubble}>
                <Avatar name={b.displayName} uri={b.avatarUrl} size="sm" />
                <Text style={styles.bubbleName} numberOfLines={1}>
                  {b.displayName.split(' ')[0]}
                </Text>
                <Text style={[styles.bubbleAmount, { color }]}>
                  {b.amount === 0 ? '--' : formatCents(Math.abs(b.amount), currency)}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    paddingVertical: theme.spacing.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  totalLabel: {
    ...theme.text.bodyMedium,
    color: colors.text.secondary,
  },
  totalAmount: {
    ...theme.text.amount,
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  bubble: {
    alignItems: 'center',
    marginRight: theme.spacing.lg,
    width: 60,
  },
  bubbleName: {
    ...theme.text.caption,
    color: colors.text.secondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  bubbleAmount: {
    ...theme.text.amountSmall,
    marginTop: 2,
  },
});
