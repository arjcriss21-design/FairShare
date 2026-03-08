import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { useGroupStore } from '@/stores/groupStore';
import { useExpenseStore } from '@/stores/expenseStore';
import { useAuthStore } from '@/stores/authStore';
import { simplifyDebts } from '@/utils/debtSimplifier';
import { SettlementCard } from '@/components/settle/SettlementCard';
import { ConfettiOverlay } from '@/components/settle/ConfettiOverlay';
import { EmptyState } from '@/components/ui/EmptyState';
import type { RootStackScreenProps } from '@/navigation/types';
import type { SimplifiedDebt, CurrencyCode } from '@/types/models';

const SETTLEMENT_METHODS = [
  { key: 'cash', label: 'Cash', icon: 'cash-outline' as const },
  { key: 'upi', label: 'UPI', icon: 'phone-portrait-outline' as const },
  { key: 'paypal', label: 'PayPal', icon: 'logo-paypal' as const },
  { key: 'venmo', label: 'Venmo', icon: 'card-outline' as const },
  { key: 'other', label: 'Other', icon: 'ellipsis-horizontal' as const },
];

export function SettleUpScreen({ navigation, route }: RootStackScreenProps<'SettleUp'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const { groupId } = route.params;
  const group = useGroupStore((s) => s.groups.find((g) => g.id === groupId));
  const fetchExpenses = useExpenseStore((s) => s.fetchExpenses);
  const getGroupBalances = useExpenseStore((s) => s.getGroupBalances);
  const recordSettlement = useExpenseStore((s) => s.recordSettlement);
  const userId = useAuthStore((s) => s.user?.id) ?? '';

  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    fetchExpenses(groupId);
  }, [groupId]);

  if (!group) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Group not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const balances = getGroupBalances(groupId, group.members);
  const debts = simplifyDebts(balances);
  const currency = (group.currency ?? 'USD') as CurrencyCode;

  // Separate into: debts involving current user first, then others
  const myDebts = debts.filter((d) => d.from.userId === userId || d.to.userId === userId);
  const otherDebts = debts.filter((d) => d.from.userId !== userId && d.to.userId !== userId);

  const handleRecordPayment = (debt: SimplifiedDebt) => {
    Alert.alert(
      'Record Payment',
      `Record ${debt.from.displayName} paying ${debt.to.displayName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Record',
          onPress: async () => {
            try {
              await recordSettlement(
                groupId,
                debt.from.userId,
                debt.to.userId,
                debt.amount,
                currency,
                'cash',
              );
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              setShowConfetti(true);
            } catch (error) {
              Alert.alert('Error', 'Failed to record payment.');
              console.error(error);
            }
          },
        },
      ],
    );
  };

  const handleRemind = (debt: SimplifiedDebt) => {
    Alert.alert(
      'Reminder Sent',
      `A reminder has been sent to ${debt.from.displayName}.`,
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleConfettiComplete = () => {
    setShowConfetti(false);
  };

  const allSettled = debts.length === 0;

  return (
    <SafeAreaView style={styles.container}>
      <ConfettiOverlay visible={showConfetti} onComplete={handleConfettiComplete} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Settle Up</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Group Info */}
        <View style={styles.groupInfo}>
          <Text style={styles.groupEmoji}>{group.emoji}</Text>
          <Text style={styles.groupName}>{group.name}</Text>
        </View>

        {allSettled ? (
          <EmptyState
            icon={<Text style={{ fontSize: 64 }}>{'🎉'}</Text>}
            title="All settled up!"
            subtitle="No outstanding balances in this group"
          />
        ) : (
          <>
            {/* Your debts */}
            {myDebts.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>YOUR BALANCES</Text>
                {myDebts.map((debt, i) => (
                  <SettlementCard
                    key={`my-${i}`}
                    debt={debt}
                    currency={currency}
                    currentUserId={userId}
                    onRecordPayment={handleRecordPayment}
                    onRemind={handleRemind}
                  />
                ))}
              </>
            )}

            {/* Other debts in the group */}
            {otherDebts.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: theme.spacing.xl }]}>
                  OTHER BALANCES
                </Text>
                {otherDebts.map((debt, i) => (
                  <SettlementCard
                    key={`other-${i}`}
                    debt={debt}
                    currency={currency}
                    currentUserId={userId}
                    onRecordPayment={handleRecordPayment}
                    onRemind={handleRemind}
                  />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...theme.text.body,
    color: colors.text.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.md,
  },
  backButton: {
    padding: theme.spacing.xs,
  },
  headerTitle: {
    ...theme.text.h3,
    color: colors.text.primary,
  },
  scroll: {
    padding: theme.screen.paddingHorizontal,
    paddingBottom: 100,
  },
  groupInfo: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  groupEmoji: {
    fontSize: 48,
    marginBottom: theme.spacing.sm,
  },
  groupName: {
    ...theme.text.h2,
    color: colors.text.primary,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    marginBottom: theme.spacing.md,
  },
});
