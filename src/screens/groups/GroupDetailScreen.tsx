import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  SectionList,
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
import { BalanceSummary } from '@/components/groups/BalanceSummary';
import { ExpenseRow } from '@/components/expenses/ExpenseRow';
import { SearchBar } from '@/components/ui/SearchBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { generateGroupInviteMessage, copyToClipboard } from '@/utils/sharing';
import type { RootStackScreenProps } from '@/navigation/types';
import type { Expense } from '@/types/models';

export function GroupDetailScreen({ navigation, route }: RootStackScreenProps<'GroupDetail'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const { groupId } = route.params;
  const currentGroup = useGroupStore((s) => s.currentGroup);
  const fetchGroupById = useGroupStore((s) => s.fetchGroupById);
  const expenses = useExpenseStore((s) => s.expensesByGroup[groupId] ?? []);
  const fetchExpenses = useExpenseStore((s) => s.fetchExpenses);
  const getGroupBalances = useExpenseStore((s) => s.getGroupBalances);
  const userId = useAuthStore((s) => s.user?.id) ?? '';

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchGroupById(groupId);
    fetchExpenses(groupId);
  }, [groupId]);

  const group = currentGroup?.id === groupId ? currentGroup : null;

  // Filter expenses by search query
  const filteredExpenses = useMemo(() => {
    if (!searchQuery.trim()) return expenses;
    const q = searchQuery.toLowerCase();
    return expenses.filter((e) =>
      e.description.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q),
    );
  }, [expenses, searchQuery]);

  if (!group) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const balances = getGroupBalances(groupId, group.members);
  const memberMap = new Map(group.members.map((m) => [m.userId, m]));

  const handleInvite = async () => {
    const message = generateGroupInviteMessage(group.name, group.emoji, group.shareCode);
    await copyToClipboard(message);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied!', 'Invite link copied to clipboard. Share it with friends!');
  };

  const handleAddExpense = () => {
    navigation.navigate('AddExpense', { groupId: group.id });
  };

  const handleSettleUp = () => {
    navigation.navigate('SettleUp', { groupId: group.id });
  };

  const handleExpensePress = (expense: Expense) => {
    navigation.navigate('ExpenseDetail', { expenseId: expense.id, groupId: group.id });
  };

  const sections = [{ title: 'expenses', data: filteredExpenses }];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerEmoji}>{group.emoji}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{group.name}</Text>
        </View>
        <Pressable
          onPress={() => {
            Alert.alert(
              `${group.emoji} ${group.name}`,
              `${group.members.length} members · ${group.currency}\nInvite code: ${group.shareCode}`,
              [
                { text: 'Copy Invite Link', onPress: handleInvite },
                { text: 'Cancel', style: 'cancel' },
              ],
            );
          }}
          style={styles.settingsButton}
        >
          <Ionicons name="settings-outline" size={22} color={colors.text.secondary} />
        </Pressable>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            {/* Quick Actions */}
            <View style={styles.actions}>
              <Pressable style={styles.actionButton} onPress={handleAddExpense}>
                <View style={[styles.actionIcon, { backgroundColor: theme.colors.brand.primary + '20' }]}>
                  <Ionicons name="add" size={22} color={theme.colors.brand.primary} />
                </View>
                <Text style={styles.actionText}>Add</Text>
              </Pressable>
              <Pressable style={styles.actionButton} onPress={handleSettleUp}>
                <View style={[styles.actionIcon, { backgroundColor: theme.colors.brand.secondary + '20' }]}>
                  <Ionicons name="cash-outline" size={22} color={theme.colors.brand.secondary} />
                </View>
                <Text style={styles.actionText}>Settle</Text>
              </Pressable>
              <Pressable style={styles.actionButton} onPress={handleInvite}>
                <View style={[styles.actionIcon, { backgroundColor: theme.colors.info + '20' }]}>
                  <Ionicons name="person-add-outline" size={20} color={theme.colors.info} />
                </View>
                <Text style={styles.actionText}>Invite</Text>
              </Pressable>
            </View>

            {/* Balance Summary */}
            <BalanceSummary balances={balances} currency={group.currency} currentUserId={userId} />

            {/* Expense Search Bar */}
            {expenses.length > 0 && (
              <View style={styles.searchContainer}>
                <SearchBar
                  placeholder="Search expenses..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onClear={() => setSearchQuery('')}
                />
              </View>
            )}
          </>
        }
        renderSectionHeader={() => (
          <Text style={[styles.sectionLabel, { marginTop: theme.spacing.md }]}>
            {searchQuery.trim()
              ? `RESULTS (${filteredExpenses.length})`
              : 'EXPENSES'}
          </Text>
        )}
        renderItem={({ item }) => {
          const payer = memberMap.get(item.paidBy);
          const userSplit = item.splits.find((s) => s.userId === userId);
          return (
            <ExpenseRow
              expense={item}
              payerName={payer?.userId === userId ? 'you' : payer?.displayName ?? 'Unknown'}
              currentUserSplit={userSplit?.amount}
              onPress={() => handleExpensePress(item)}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={null}
        ListFooterComponent={
          <>
            {filteredExpenses.length === 0 && !searchQuery.trim() && (
              <EmptyState
                icon={<Text style={{ fontSize: 48 }}>{'🧾'}</Text>}
                title="No expenses yet"
                subtitle="Add your first expense to start tracking"
                actionLabel="Add Expense"
                onAction={handleAddExpense}
              />
            )}

            {filteredExpenses.length === 0 && searchQuery.trim() && (
              <EmptyState
                icon={<Text style={{ fontSize: 48 }}>{'🔍'}</Text>}
                title="No matching expenses"
                subtitle={`No expenses matching "${searchQuery}"`}
              />
            )}

            {/* Invite Link */}
            <Pressable style={styles.inviteBar} onPress={handleInvite}>
              <Ionicons name="link-outline" size={18} color={theme.colors.brand.primary} />
              <Text style={styles.inviteText}>Invite more people</Text>
            </Pressable>
          </>
        }
      />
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
  loadingText: {
    ...theme.text.body,
    color: colors.text.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.md,
  },
  backButton: {
    padding: theme.spacing.xs,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  headerEmoji: {
    fontSize: 22,
  },
  headerTitle: {
    ...theme.text.h3,
    color: colors.text.primary,
  },
  settingsButton: {
    padding: theme.spacing.xs,
  },
  list: {
    padding: theme.screen.paddingHorizontal,
    paddingBottom: 100,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.xxl,
    paddingVertical: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  actionButton: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    ...theme.text.caption,
    color: colors.text.secondary,
  },
  searchContainer: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    marginBottom: theme.spacing.sm,
  },
  separator: {
    height: 1,
    backgroundColor: colors.borderLight,
  },
  inviteBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
    marginTop: theme.spacing.xxl,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  inviteText: {
    ...theme.text.bodyMedium,
    color: theme.colors.brand.primary,
  },
});
