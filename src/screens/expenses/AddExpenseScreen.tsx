import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn } from 'react-native-reanimated';
import { theme, CATEGORIES, type CategoryKey } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { SplitSelector } from '@/components/expenses/SplitSelector';
import { ReceiptPhoto } from '@/components/expenses/ReceiptPhoto';
import { useGroupStore } from '@/stores/groupStore';
import { useExpenseStore } from '@/stores/expenseStore';
import { useAuthStore } from '@/stores/authStore';
import { getCurrencySymbol } from '@/utils/currency';
import { getExactSplitDifference, getPercentageSplitDifference } from '@/utils/splitCalculator';
import type { RootStackScreenProps } from '@/navigation/types';
import type { CurrencyCode, GroupMember } from '@/types/models';

const DRAFT_KEY = 'fairshare_expense_draft';

const categoryEntries = Object.entries(CATEGORIES) as [CategoryKey, typeof CATEGORIES[CategoryKey]][];

// Simple keyword → category mapping for auto-detection
const CATEGORY_KEYWORDS: Record<string, CategoryKey> = {
  uber: 'transport', lyft: 'transport', taxi: 'transport', cab: 'transport', gas: 'transport', fuel: 'transport',
  pizza: 'food', dinner: 'food', lunch: 'food', breakfast: 'food', restaurant: 'food', food: 'food', meal: 'food',
  coffee: 'drinks', beer: 'drinks', drinks: 'drinks', bar: 'drinks', wine: 'drinks',
  grocery: 'groceries', groceries: 'groceries', supermarket: 'groceries',
  hotel: 'accommodation', airbnb: 'accommodation', hostel: 'accommodation', rent: 'rent',
  movie: 'entertainment', netflix: 'entertainment', spotify: 'subscriptions',
  flight: 'travel', train: 'travel', bus: 'travel',
};

function detectCategory(description: string): CategoryKey | null {
  const lower = description.toLowerCase();
  for (const [keyword, category] of Object.entries(CATEGORY_KEYWORDS)) {
    if (lower.includes(keyword)) return category;
  }
  return null;
}

interface DraftData {
  groupId: string;
  amountText: string;
  description: string;
  category: CategoryKey;
  notes: string;
  receiptUri?: string;
  savedAt: number;
}

export function AddExpenseScreen({ navigation, route }: RootStackScreenProps<'AddExpense'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const { groupId, expenseId } = route.params;
  const isEditMode = !!expenseId;

  const group = useGroupStore((s) => s.groups.find((g) => g.id === groupId));
  const userId = useAuthStore((s) => s.user?.id) ?? '';
  const addExpense = useExpenseStore((s) => s.addExpense);
  const updateExpense = useExpenseStore((s) => s.updateExpense);
  const existingExpense = useExpenseStore((s) =>
    isEditMode ? (s.expensesByGroup[groupId] ?? []).find((e) => e.id === expenseId) : undefined,
  );

  const [amountText, setAmountText] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryKey>('other');
  const [paidBy, setPaidBy] = useState(userId);
  const [splitMethod, setSplitMethod] = useState<'equal' | 'exact' | 'percentage'>('equal');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [exactAmounts, setExactAmounts] = useState<Record<string, number>>({});
  const [percentages, setPercentages] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [receiptUri, setReceiptUri] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currency = (group?.currency ?? 'USD') as CurrencyCode;
  const members = group?.members ?? [];
  const amountCents = Math.round(parseFloat(amountText || '0') * 100);

  // ── EDIT MODE: Pre-fill from existing expense ──
  useEffect(() => {
    if (isEditMode && existingExpense) {
      setAmountText((existingExpense.amount / 100).toFixed(2));
      setDescription(existingExpense.description);
      setCategory(existingExpense.category);
      setPaidBy(existingExpense.paidBy);
      setSplitMethod(existingExpense.splitMethod);
      setSelectedMembers(existingExpense.splits.map((s) => s.userId));
      setReceiptUri(existingExpense.receiptUrl);
      if (existingExpense.notes) {
        setNotes(existingExpense.notes);
        setShowNotes(true);
      }
      if (existingExpense.splitMethod === 'exact') {
        const ea: Record<string, number> = {};
        existingExpense.splits.forEach((s) => { ea[s.userId] = s.amount; });
        setExactAmounts(ea);
      }
      if (existingExpense.splitMethod === 'percentage') {
        const pcts: Record<string, number> = {};
        existingExpense.splits.forEach((s) => {
          pcts[s.userId] = Math.round((s.amount / existingExpense.amount) * 100);
        });
        setPercentages(pcts);
      }
    }
  }, [isEditMode, existingExpense]);

  // ── DRAFT RESTORE: Only for add mode ──
  useEffect(() => {
    if (isEditMode) return;
    const loadDraft = async () => {
      try {
        const raw = await AsyncStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const draft: DraftData = JSON.parse(raw);
        // Only restore if same group and less than 24h old
        if (draft.groupId === groupId && Date.now() - draft.savedAt < 86400000) {
          setHasDraft(true);
        }
      } catch {}
    };
    loadDraft();
  }, [groupId, isEditMode]);

  const restoreDraft = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft: DraftData = JSON.parse(raw);
      setAmountText(draft.amountText);
      setDescription(draft.description);
      setCategory(draft.category);
      setNotes(draft.notes);
      if (draft.notes) setShowNotes(true);
      if (draft.receiptUri) setReceiptUri(draft.receiptUri);
      setHasDraft(false);
    } catch {}
  }, []);

  const dismissDraft = useCallback(async () => {
    setHasDraft(false);
    await AsyncStorage.removeItem(DRAFT_KEY);
  }, []);

  // ── DRAFT AUTO-SAVE: Save form state periodically (add mode only) ──
  useEffect(() => {
    if (isEditMode) return;
    if (!amountText && !description) return;

    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(async () => {
      const draft: DraftData = {
        groupId,
        amountText,
        description,
        category,
        notes,
        receiptUri,
        savedAt: Date.now(),
      };
      await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }, 2000);

    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [amountText, description, category, notes, receiptUri, groupId, isEditMode]);

  // Initialize selected members to all
  useEffect(() => {
    if (members.length > 0 && selectedMembers.length === 0 && !isEditMode) {
      setSelectedMembers(members.map((m) => m.userId));
    }
  }, [members]);

  // Auto-detect category from description (only in add mode)
  useEffect(() => {
    if (isEditMode) return;
    const detected = detectCategory(description);
    if (detected) setCategory(detected);
  }, [description, isEditMode]);

  const handleToggleMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleExactAmountChange = (memberId: string, cents: number) => {
    setExactAmounts((prev) => ({ ...prev, [memberId]: cents }));
  };

  const handlePercentageChange = (memberId: string, pct: number) => {
    setPercentages((prev) => ({ ...prev, [memberId]: pct }));
  };

  const canSave = (): boolean => {
    if (!description.trim() || amountCents <= 0 || selectedMembers.length === 0) return false;
    if (splitMethod === 'exact') return getExactSplitDifference(amountCents, exactAmounts) === 0;
    if (splitMethod === 'percentage') return getPercentageSplitDifference(percentages) === 0;
    return true;
  };

  const handleSave = async () => {
    if (!canSave()) return;

    setIsSaving(true);
    try {
      const commonInput = {
        groupId,
        description: description.trim(),
        amount: amountCents,
        currency,
        category,
        paidBy,
        splitMethod,
        memberIds: selectedMembers,
        exactAmounts: splitMethod === 'exact' ? exactAmounts : undefined,
        percentages: splitMethod === 'percentage' ? percentages : undefined,
        date: new Date().toISOString().split('T')[0],
        notes: notes.trim() || undefined,
        receiptUrl: receiptUri,
      };

      if (isEditMode && expenseId) {
        await updateExpense({ ...commonInput, expenseId });
      } else {
        await addExpense(commonInput);
        await AsyncStorage.removeItem(DRAFT_KEY);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', `Failed to ${isEditMode ? 'update' : 'add'} expense. Please try again.`);
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!group) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Group not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{isEditMode ? 'Edit Expense' : 'Add Expense'}</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Draft restore banner */}
          {hasDraft && !isEditMode && (
            <Animated.View entering={FadeIn} style={styles.draftBanner}>
              <Text style={styles.draftText}>You have an unsaved draft</Text>
              <View style={styles.draftActions}>
                <Pressable onPress={restoreDraft}>
                  <Text style={styles.draftRestore}>Restore</Text>
                </Pressable>
                <Pressable onPress={dismissDraft}>
                  <Text style={styles.draftDismiss}>Dismiss</Text>
                </Pressable>
              </View>
            </Animated.View>
          )}

          {/* Amount Input */}
          <View style={styles.amountContainer}>
            <Text style={styles.currencySymbol}>{getCurrencySymbol(currency)}</Text>
            <TextInput
              style={styles.amountInput}
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.text.tertiary}
              autoFocus={!isEditMode}
            />
          </View>

          {/* Description */}
          <TextInput
            style={styles.descriptionInput}
            placeholder="What was it for?"
            placeholderTextColor={colors.text.tertiary}
            value={description}
            onChangeText={setDescription}
            maxLength={100}
          />

          {/* Category Selector */}
          <Text style={styles.sectionLabel}>CATEGORY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryRow}>
            {categoryEntries.map(([key, config]) => (
              <Pressable
                key={key}
                onPress={() => {
                  setCategory(key);
                  Haptics.selectionAsync();
                }}
                style={[styles.categoryChip, category === key && styles.categoryChipActive]}
              >
                <Text style={styles.categoryEmoji}>{config.emoji}</Text>
                {category === key && (
                  <Text style={styles.categoryLabel}>{config.label}</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>

          {/* Paid By */}
          <Text style={styles.sectionLabel}>PAID BY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.paidByRow}>
            {members.map((member) => (
              <Pressable
                key={member.userId}
                onPress={() => {
                  setPaidBy(member.userId);
                  Haptics.selectionAsync();
                }}
                style={[styles.paidByItem, paidBy === member.userId && styles.paidByItemActive]}
              >
                <Avatar name={member.displayName} uri={member.avatarUrl} size="sm" />
                <Text
                  style={[styles.paidByName, paidBy === member.userId && styles.paidByNameActive]}
                  numberOfLines={1}
                >
                  {member.userId === userId ? 'You' : member.displayName.split(' ')[0]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Split Selector */}
          <Text style={styles.sectionLabel}>SPLIT BETWEEN</Text>
          <SplitSelector
            totalCents={amountCents}
            currency={currency}
            members={members}
            selectedMembers={selectedMembers}
            onToggleMember={handleToggleMember}
            splitMethod={splitMethod}
            onChangeSplitMethod={setSplitMethod}
            exactAmounts={exactAmounts}
            onChangeExactAmount={handleExactAmountChange}
            percentages={percentages}
            onChangePercentage={handlePercentageChange}
          />

          {/* Receipt Photo */}
          <View style={{ marginTop: theme.spacing.xl }}>
            <Text style={styles.sectionLabel}>RECEIPT</Text>
            <ReceiptPhoto
              receiptUrl={receiptUri}
              onPhotoSelected={setReceiptUri}
              onPhotoRemoved={() => setReceiptUri(undefined)}
              editable
            />
          </View>

          {/* Notes */}
          {showNotes ? (
            <Animated.View entering={FadeIn}>
              <Text style={[styles.sectionLabel, { marginTop: theme.spacing.xl }]}>NOTES</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Add a note..."
                placeholderTextColor={colors.text.tertiary}
                value={notes}
                onChangeText={setNotes}
                multiline
                maxLength={200}
              />
            </Animated.View>
          ) : (
            <Pressable onPress={() => setShowNotes(true)} style={styles.addNoteButton}>
              <Ionicons name="create-outline" size={16} color={colors.text.tertiary} />
              <Text style={styles.addNoteText}>Add note</Text>
            </Pressable>
          )}

          {/* Save Button */}
          <View style={styles.saveContainer}>
            <Button
              title={isEditMode ? 'Save Changes' : 'Add Expense'}
              onPress={handleSave}
              loading={isSaving}
              disabled={!canSave()}
              size="lg"
              style={{ width: '100%' }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  cancelText: {
    ...theme.text.body,
    color: theme.colors.brand.primary,
  },
  headerTitle: {
    ...theme.text.h3,
    color: colors.text.primary,
  },
  errorText: {
    ...theme.text.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 100,
  },
  scroll: {
    padding: theme.screen.paddingHorizontal,
    paddingBottom: 100,
  },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.brand.primary + '15',
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.brand.primary + '30',
  },
  draftText: {
    ...theme.text.bodySmall,
    color: colors.text.primary,
    flex: 1,
  },
  draftActions: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
  },
  draftRestore: {
    ...theme.text.bodySmall,
    fontFamily: theme.fonts.bodySemiBold,
    color: theme.colors.brand.primary,
  },
  draftDismiss: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl,
  },
  currencySymbol: {
    ...theme.text.displayLarge,
    color: colors.text.tertiary,
    marginRight: theme.spacing.xs,
  },
  amountInput: {
    ...theme.text.displayLarge,
    color: colors.text.primary,
    minWidth: 100,
    textAlign: 'center',
  },
  descriptionInput: {
    ...theme.text.h3,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    marginBottom: theme.spacing.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.xl,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: theme.radius.full,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginRight: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    borderColor: theme.colors.brand.primary,
    backgroundColor: theme.colors.brand.primary + '15',
  },
  categoryEmoji: {
    fontSize: 18,
  },
  categoryLabel: {
    ...theme.text.caption,
    color: theme.colors.brand.primary,
    marginLeft: theme.spacing.xs,
    fontFamily: theme.fonts.bodyMedium,
  },
  paidByRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.xl,
  },
  paidByItem: {
    alignItems: 'center',
    marginRight: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: theme.spacing.xs,
  },
  paidByItemActive: {
    borderColor: theme.colors.brand.primary,
    backgroundColor: theme.colors.brand.primary + '10',
  },
  paidByName: {
    ...theme.text.caption,
    color: colors.text.secondary,
  },
  paidByNameActive: {
    color: theme.colors.brand.primary,
    fontFamily: theme.fonts.bodyMedium,
  },
  addNoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
  },
  addNoteText: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
  },
  notesInput: {
    ...theme.text.bodySmall,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  saveContainer: {
    marginTop: theme.spacing.xxxl,
  },
});
