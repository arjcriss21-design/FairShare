import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { CategoryIcon } from './CategoryIcon';
import { formatCents } from '@/utils/currency';
import { format } from 'date-fns';
import type { Expense } from '@/types/models';

interface ExpenseRowProps {
  expense: Expense;
  payerName: string;
  currentUserSplit?: number; // cents
  onPress: () => void;
}

export function ExpenseRow({ expense, payerName, currentUserSplit, onPress }: ExpenseRowProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  return (
    <Pressable onPress={onPress} style={styles.container}>
      <CategoryIcon category={expense.category} size="md" />

      <View style={styles.info}>
        <Text style={styles.description} numberOfLines={1}>{expense.description}</Text>
        <Text style={styles.meta}>
          Paid by {payerName} · {format(new Date(expense.date), 'MMM d')}
        </Text>
      </View>

      <View style={styles.amounts}>
        <Text style={styles.totalAmount}>{formatCents(expense.amount, expense.currency)}</Text>
        {currentUserSplit !== undefined && currentUserSplit > 0 && (
          <Text style={styles.yourShare}>your share {formatCents(currentUserSplit, expense.currency)}</Text>
        )}
      </View>
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  info: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  description: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  meta: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  amounts: {
    alignItems: 'flex-end',
  },
  totalAmount: {
    ...theme.text.amountSmall,
    color: colors.text.primary,
  },
  yourShare: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
});
