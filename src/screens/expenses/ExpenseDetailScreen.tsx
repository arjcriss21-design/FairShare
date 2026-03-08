import React, { useState, useCallback, useEffect } from 'react';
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
import { format } from 'date-fns';
import { theme, CATEGORIES } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { CategoryIcon } from '@/components/expenses/CategoryIcon';
import { Avatar } from '@/components/ui/Avatar';
import { CommentThread } from '@/components/expenses/CommentThread';
import { ReceiptPhoto } from '@/components/expenses/ReceiptPhoto';
import { useExpenseStore } from '@/stores/expenseStore';
import { useGroupStore } from '@/stores/groupStore';
import { useAuthStore } from '@/stores/authStore';
import { formatCents } from '@/utils/currency';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';
import type { RootStackScreenProps } from '@/navigation/types';
import type { ExpenseComment } from '@/types/models';
import * as Crypto from 'expo-crypto';

export function ExpenseDetailScreen({ navigation, route }: RootStackScreenProps<'ExpenseDetail'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const { expenseId, groupId } = route.params;
  const expenses = useExpenseStore((s) => s.expensesByGroup[groupId] ?? []);
  const deleteExpense = useExpenseStore((s) => s.deleteExpense);
  const group = useGroupStore((s) => s.groups.find((g) => g.id === groupId));
  const userId = useAuthStore((s) => s.user?.id) ?? '';
  const userName = useAuthStore((s) => s.user?.displayName) ?? 'You';

  const expense = expenses.find((e) => e.id === expenseId);

  // Comments state
  const [comments, setComments] = useState<ExpenseComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  // Fetch comments
  useEffect(() => {
    if (!expense) return;
    fetchComments();
  }, [expenseId]);

  const fetchComments = useCallback(async () => {
    if (DEV_SKIP_AUTH) {
      setComments([
        {
          id: 'dev-cmt-001',
          expenseId,
          userId: 'dev-user-002',
          displayName: 'Alex Kim',
          text: 'Can we split this differently? I only had a salad.',
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
      ]);
      return;
    }

    setCommentsLoading(true);
    try {
      const { data, error } = await supabase
        .from('expense_comments')
        .select('id, expense_id, user_id, text, created_at, profiles:user_id(display_name, avatar_url)')
        .eq('expense_id', expenseId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const mapped: ExpenseComment[] = (data ?? []).map((c: any) => ({
        id: c.id,
        expenseId: c.expense_id,
        userId: c.user_id,
        displayName: c.profiles?.display_name ?? 'Unknown',
        avatarUrl: c.profiles?.avatar_url ?? undefined,
        text: c.text,
        createdAt: c.created_at,
      }));
      setComments(mapped);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setCommentsLoading(false);
    }
  }, [expenseId]);

  const handleSendComment = useCallback(async (text: string) => {
    if (DEV_SKIP_AUTH) {
      const newComment: ExpenseComment = {
        id: Crypto.randomUUID(),
        expenseId,
        userId,
        displayName: userName,
        text,
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => [...prev, newComment]);
      return;
    }

    try {
      const { error } = await supabase.from('expense_comments').insert({
        expense_id: expenseId,
        user_id: userId,
        text,
      });
      if (error) throw error;
      await fetchComments();
    } catch (error) {
      Alert.alert('Error', 'Failed to post comment.');
      console.error(error);
    }
  }, [expenseId, userId, userName, fetchComments]);

  if (!expense || !group) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Expense not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const memberMap = new Map(group.members.map((m) => [m.userId, m]));
  const payer = memberMap.get(expense.paidBy);
  const categoryConfig = CATEGORIES[expense.category] ?? CATEGORIES.other;
  const canDelete = expense.createdBy === userId;
  const canEdit = expense.createdBy === userId;

  const handleDelete = () => {
    Alert.alert(
      'Delete Expense',
      `Delete "${expense.description}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteExpense(expense.id, groupId);
            navigation.goBack();
          },
        },
      ],
    );
  };

  const handleEdit = () => {
    navigation.navigate('AddExpense', { groupId, expenseId: expense.id });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Expense</Text>
        <View style={styles.headerActions}>
          {canEdit && (
            <Pressable onPress={handleEdit} style={styles.actionButton}>
              <Ionicons name="pencil-outline" size={20} color={theme.colors.brand.primary} />
            </Pressable>
          )}
          {canDelete && (
            <Pressable onPress={handleDelete} style={styles.actionButton}>
              <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
            </Pressable>
          )}
          {!canEdit && !canDelete && <View style={{ width: 40 }} />}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <CategoryIcon category={expense.category} size="lg" />
          <Text style={styles.heroAmount}>{formatCents(expense.amount, expense.currency)}</Text>
          <Text style={styles.heroDescription}>{expense.description}</Text>
          <Text style={styles.heroMeta}>
            {categoryConfig.label} · {format(new Date(expense.date), 'MMMM d, yyyy')}
          </Text>
        </View>

        {/* Receipt Photo */}
        {expense.receiptUrl && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>RECEIPT</Text>
            <ReceiptPhoto receiptUrl={expense.receiptUrl} onPhotoSelected={() => {}} editable={false} />
          </View>
        )}

        {/* Paid By */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>PAID BY</Text>
          <View style={styles.payerRow}>
            <Avatar name={payer?.displayName ?? 'Unknown'} uri={payer?.avatarUrl} size="sm" />
            <Text style={styles.payerName}>{payer?.displayName ?? 'Unknown'}</Text>
            <Text style={styles.payerAmount}>{formatCents(expense.amount, expense.currency)}</Text>
          </View>
        </View>

        {/* Split Details */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            SPLIT ({expense.splitMethod.toUpperCase()})
          </Text>
          {expense.splits.map((split) => {
            const member = memberMap.get(split.userId);
            return (
              <View key={split.userId} style={styles.splitRow}>
                <Avatar name={member?.displayName ?? 'Unknown'} uri={member?.avatarUrl} size="sm" />
                <Text style={styles.splitName}>
                  {member?.displayName ?? 'Unknown'}
                  {split.userId === userId && <Text style={styles.youTag}> (you)</Text>}
                </Text>
                <Text style={styles.splitAmount}>{formatCents(split.amount, expense.currency)}</Text>
              </View>
            );
          })}
        </View>

        {/* Notes */}
        {expense.notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>NOTES</Text>
            <Text style={styles.notesText}>{expense.notes}</Text>
          </View>
        ) : null}

        {/* Comments Thread */}
        <CommentThread
          comments={comments}
          onSendComment={handleSendComment}
          isLoading={commentsLoading}
        />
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  actionButton: {
    padding: theme.spacing.xs,
  },
  scroll: {
    padding: theme.screen.paddingHorizontal,
    paddingBottom: 100,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    marginBottom: theme.spacing.xl,
  },
  heroAmount: {
    ...theme.text.displayMedium,
    color: colors.text.primary,
    marginTop: theme.spacing.lg,
  },
  heroDescription: {
    ...theme.text.h3,
    color: colors.text.secondary,
    marginTop: theme.spacing.sm,
  },
  heroMeta: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: theme.spacing.xs,
  },
  section: {
    marginBottom: theme.spacing.xxl,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    marginBottom: theme.spacing.md,
  },
  payerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  payerName: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
    flex: 1,
  },
  payerAmount: {
    ...theme.text.amountSmall,
    color: colors.text.primary,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  splitName: {
    ...theme.text.body,
    color: colors.text.primary,
    flex: 1,
  },
  youTag: {
    color: colors.text.tertiary,
  },
  splitAmount: {
    ...theme.text.amountSmall,
    color: colors.text.secondary,
  },
  notesText: {
    ...theme.text.body,
    color: colors.text.secondary,
  },
});
