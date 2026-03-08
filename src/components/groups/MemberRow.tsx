import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Avatar } from '@/components/ui/Avatar';
import { formatCents } from '@/utils/currency';
import type { GroupMember, CurrencyCode } from '@/types/models';

interface MemberRowProps {
  member: GroupMember;
  balance?: number; // cents
  currency?: CurrencyCode;
  isCurrentUser?: boolean;
}

export function MemberRow({ member, balance, currency = 'USD', isCurrentUser = false }: MemberRowProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const balanceColor = balance !== undefined
    ? balance > 0
      ? theme.colors.money.positive
      : balance < 0
      ? theme.colors.money.negative
      : theme.colors.money.neutral
    : colors.text.tertiary;

  return (
    <View style={styles.container}>
      <Avatar name={member.displayName} uri={member.avatarUrl} size="sm" />

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {member.displayName}
          {isCurrentUser && <Text style={styles.youTag}> (you)</Text>}
        </Text>
        <Text style={styles.role}>
          {member.role === 'admin' ? 'Admin' : 'Member'}
        </Text>
      </View>

      {balance !== undefined && (
        <Text style={[styles.balance, { color: balanceColor }]}>
          {balance === 0 ? 'settled' : formatCents(Math.abs(balance), currency)}
        </Text>
      )}
    </View>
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
  name: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  youTag: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
  },
  role: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  balance: {
    ...theme.text.amountSmall,
  },
});
