import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { theme, CATEGORIES } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { useAuthStore } from '@/stores/authStore';
import { useGroupStore } from '@/stores/groupStore';
import { useExpenseStore } from '@/stores/expenseStore';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { formatCents } from '@/utils/currency';
import type { MainTabScreenProps } from '@/navigation/types';
import type { Expense, CurrencyCode } from '@/types/models';

interface ActivityItem {
  id: string;
  expense: Expense;
  groupId: string;
  groupName: string;
  groupEmoji: string;
  payerName: string;
}

export function HomeScreen({ navigation }: MainTabScreenProps<'Home'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const user = useAuthStore((s) => s.user);
  const groups = useGroupStore((s) => s.groups);
  const fetchGroups = useGroupStore((s) => s.fetchGroups);
  const expensesByGroup = useExpenseStore((s) => s.expensesByGroup);
  const fetchExpenses = useExpenseStore((s) => s.fetchExpenses);
  const getGroupBalances = useExpenseStore((s) => s.getGroupBalances);
  const [refreshing, setRefreshing] = React.useState(false);

  useEffect(() => {
    fetchGroups();
  }, []);

  // Fetch expenses for all groups
  useEffect(() => {
    groups.forEach((g) => fetchExpenses(g.id));
  }, [groups.length]);

  // Calculate total balance across all groups
  const totalBalance = useMemo(() => {
    if (!user) return 0;
    let total = 0;
    for (const group of groups) {
      const balances = getGroupBalances(group.id, group.members);
      const myBalance = balances.find((b) => b.userId === user.id);
      if (myBalance) total += myBalance.amount;
    }
    return total;
  }, [groups, expensesByGroup, user]);

  // Build activity feed from recent expenses across all groups
  const activityFeed = useMemo((): ActivityItem[] => {
    const items: ActivityItem[] = [];
    for (const group of groups) {
      const expenses = expensesByGroup[group.id] ?? [];
      const memberMap = new Map(group.members.map((m) => [m.userId, m]));
      for (const expense of expenses) {
        const payer = memberMap.get(expense.paidBy);
        items.push({
          id: expense.id,
          expense,
          groupId: group.id,
          groupName: group.name,
          groupEmoji: group.emoji,
          payerName: expense.paidBy === user?.id ? 'You' : payer?.displayName ?? 'Someone',
        });
      }
    }
    // Sort by date descending, take latest 10
    items.sort((a, b) => new Date(b.expense.createdAt).getTime() - new Date(a.expense.createdAt).getTime());
    return items.slice(0, 10);
  }, [groups, expensesByGroup, user]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchGroups();
    for (const g of groups) {
      await fetchExpenses(g.id);
    }
    setRefreshing(false);
  };

  const handleAddExpense = () => {
    if (groups.length > 0) {
      navigation.getParent()?.navigate('AddExpense', { groupId: groups[0].id });
    } else {
      navigation.getParent()?.navigate('CreateGroup');
    }
  };

  const handleSettleUp = () => {
    if (groups.length > 0) {
      navigation.getParent()?.navigate('SettleUp', { groupId: groups[0].id });
    }
  };

  const handleNewGroup = () => {
    navigation.getParent()?.navigate('CreateGroup');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.brand.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.wordmark}>FairShare</Text>
            {user?.isEarlyAdopter && (
              <Text style={styles.badge}>Founding Member — Pro Forever</Text>
            )}
          </View>
          <Avatar name={user?.displayName ?? 'User'} uri={user?.avatarUrl} size="md" />
        </View>

        {/* Balance Hero Card */}
        <LinearGradient
          colors={totalBalance > 0
            ? [...theme.colors.brand.gradientAlt]
            : totalBalance < 0
            ? ['#FF4757', '#FF6B81'] as const
            : [colors.surface, colors.surfaceElevated] as const}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <Text style={styles.heroLabel}>
            {totalBalance > 0
              ? 'You are owed'
              : totalBalance < 0
              ? 'You owe'
              : "You're all settled up!"}
          </Text>
          {totalBalance !== 0 ? (
            <Text style={styles.heroAmount}>
              ${Math.abs(totalBalance / 100).toFixed(2)}
            </Text>
          ) : (
            <Text style={styles.heroSettled}>No outstanding balances</Text>
          )}
        </LinearGradient>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Pressable style={styles.quickAction} onPress={handleAddExpense}>
            <LinearGradient
              colors={[...theme.colors.brand.gradient]}
              style={styles.quickActionPill}
            >
              <Ionicons name="add" size={18} color={theme.colors.white} />
              <Text style={styles.quickActionText}>Add</Text>
            </LinearGradient>
          </Pressable>

          <Pressable style={styles.quickAction} onPress={handleSettleUp}>
            <LinearGradient
              colors={[...theme.colors.brand.gradientAlt]}
              style={styles.quickActionPill}
            >
              <Ionicons name="cash-outline" size={18} color={theme.colors.white} />
              <Text style={styles.quickActionText}>Settle</Text>
            </LinearGradient>
          </Pressable>

          <Pressable style={styles.quickAction} onPress={handleNewGroup}>
            <View style={styles.quickActionPillOutlined}>
              <Ionicons name="people-outline" size={18} color={colors.text.primary} />
              <Text style={styles.quickActionTextOutlined}>New Group</Text>
            </View>
          </Pressable>
        </View>

        {/* Groups Preview */}
        {groups.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>YOUR GROUPS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.groupChips}>
              {groups.map((group) => {
                const balances = getGroupBalances(group.id, group.members);
                const myBalance = balances.find((b) => b.userId === user?.id);
                const balanceAmount = myBalance?.amount ?? 0;
                return (
                  <Pressable
                    key={group.id}
                    onPress={() => navigation.getParent()?.navigate('GroupDetail', { groupId: group.id })}
                  >
                    <Card style={styles.groupChip}>
                      <Text style={styles.groupChipEmoji}>{group.emoji}</Text>
                      <Text style={styles.groupChipName} numberOfLines={1}>{group.name}</Text>
                      {balanceAmount !== 0 ? (
                        <Text
                          style={[
                            styles.groupChipBalance,
                            { color: balanceAmount > 0 ? theme.colors.money.positive : theme.colors.money.negative },
                          ]}
                        >
                          {balanceAmount > 0 ? '+' : ''}{formatCents(balanceAmount, group.currency as CurrencyCode)}
                        </Text>
                      ) : (
                        <Text style={styles.groupChipMembers}>Settled</Text>
                      )}
                    </Card>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}

        {/* Recent Activity */}
        <Text style={styles.sectionLabel}>RECENT ACTIVITY</Text>
        {activityFeed.length > 0 ? (
          <View style={styles.activityList}>
            {activityFeed.map((item) => {
              const categoryConfig = CATEGORIES[item.expense.category] ?? CATEGORIES.other;
              const userSplit = item.expense.splits.find((s) => s.userId === user?.id);
              const timeAgo = formatDistanceToNow(new Date(item.expense.createdAt), { addSuffix: true });

              return (
                <Pressable
                  key={item.id}
                  style={styles.activityRow}
                  onPress={() => navigation.getParent()?.navigate('ExpenseDetail', {
                    expenseId: item.expense.id,
                    groupId: item.groupId,
                  })}
                >
                  <Text style={styles.activityEmoji}>{categoryConfig.emoji}</Text>
                  <View style={styles.activityContent}>
                    <Text style={styles.activityText} numberOfLines={1}>
                      <Text style={styles.activityBold}>{item.payerName}</Text>
                      {' added '}
                      <Text style={styles.activityBold}>
                        {formatCents(item.expense.amount, item.expense.currency)}
                      </Text>
                      {' for '}
                      {item.expense.description}
                    </Text>
                    <Text style={styles.activityMeta}>
                      {item.groupEmoji} {item.groupName} · {timeAgo}
                    </Text>
                  </View>
                  {userSplit && (
                    <Text style={styles.activityShare}>
                      {formatCents(userSplit.amount, item.expense.currency)}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.activityEmpty}>
            <Text style={styles.activityEmptyIcon}>{'📋'}</Text>
            <Text style={styles.activityEmptyTitle}>No activity yet</Text>
            <Text style={styles.activityEmptySubtitle}>
              Add your first expense to get started
            </Text>
          </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.lg,
  },
  wordmark: {
    ...theme.text.h1,
    color: colors.text.primary,
  },
  badge: {
    ...theme.text.caption,
    color: theme.colors.brand.primary,
    marginTop: 2,
  },
  heroCard: {
    marginHorizontal: theme.screen.paddingHorizontal,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
  },
  heroLabel: {
    ...theme.text.bodyMedium,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: theme.spacing.sm,
  },
  heroAmount: {
    ...theme.text.displayLarge,
    color: theme.colors.white,
  },
  heroSettled: {
    ...theme.text.h2,
    color: 'rgba(255,255,255,0.6)',
    marginTop: theme.spacing.sm,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: theme.screen.paddingHorizontal,
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xxl,
  },
  quickAction: {
    flex: 1,
  },
  quickActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: theme.radius.full,
    gap: theme.spacing.xs,
  },
  quickActionText: {
    ...theme.text.bodySemiBold,
    color: theme.colors.white,
    fontSize: 14,
  },
  quickActionPillOutlined: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    gap: theme.spacing.xs,
  },
  quickActionTextOutlined: {
    ...theme.text.bodySemiBold,
    color: colors.text.primary,
    fontSize: 14,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    paddingHorizontal: theme.screen.paddingHorizontal,
    marginBottom: theme.spacing.md,
  },
  groupChips: {
    paddingLeft: theme.screen.paddingHorizontal,
    marginBottom: theme.spacing.xxl,
  },
  groupChip: {
    width: 140,
    marginRight: theme.spacing.md,
    padding: theme.spacing.lg,
  },
  groupChipEmoji: {
    fontSize: 28,
    marginBottom: theme.spacing.sm,
  },
  groupChipName: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  groupChipBalance: {
    ...theme.text.amountSmall,
    marginTop: 2,
  },
  groupChipMembers: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  activityList: {
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingBottom: theme.spacing.xxl,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  activityEmoji: {
    fontSize: 28,
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    ...theme.text.bodySmall,
    color: colors.text.secondary,
  },
  activityBold: {
    ...theme.text.bodySmall,
    color: colors.text.primary,
    fontFamily: theme.fonts.bodyMedium,
  },
  activityMeta: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  activityShare: {
    ...theme.text.amountSmall,
    color: colors.text.tertiary,
  },
  activityEmpty: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxxl,
    paddingHorizontal: theme.screen.paddingHorizontal,
  },
  activityEmptyIcon: {
    fontSize: 48,
    marginBottom: theme.spacing.lg,
  },
  activityEmptyTitle: {
    ...theme.text.h3,
    color: colors.text.primary,
  },
  activityEmptySubtitle: {
    ...theme.text.bodySmall,
    color: colors.text.secondary,
    marginTop: theme.spacing.xs,
  },
});
