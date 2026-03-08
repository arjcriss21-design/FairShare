import { create } from 'zustand';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';
import { calculateSplit } from '@/utils/splitCalculator';
import { calculateGroupBalances } from '@/utils/debtSimplifier';
import type { Expense, Settlement, Balance, CurrencyCode } from '@/types/models';
import type { CategoryKey } from '@/config/theme';
import * as Crypto from 'expo-crypto';

// Dev mock expenses
const DEV_MOCK_EXPENSES: Record<string, Expense[]> = {
  'dev-group-001': [
    {
      id: 'dev-exp-001',
      groupId: 'dev-group-001',
      description: 'Pizza Night',
      amount: 4500, // $45.00
      currency: 'USD',
      category: 'food',
      paidBy: 'dev-user-001',
      splitMethod: 'equal',
      splits: [
        { userId: 'dev-user-001', amount: 1500, isPaid: false },
        { userId: 'dev-user-002', amount: 1500, isPaid: false },
        { userId: 'dev-user-003', amount: 1500, isPaid: false },
      ],
      notes: '',
      date: new Date(Date.now() - 2 * 86400000).toISOString(),
      createdBy: 'dev-user-001',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'dev-exp-002',
      groupId: 'dev-group-001',
      description: 'Uber to Airport',
      amount: 3400,
      currency: 'USD',
      category: 'transport',
      paidBy: 'dev-user-002',
      splitMethod: 'equal',
      splits: [
        { userId: 'dev-user-001', amount: 1134, isPaid: false },
        { userId: 'dev-user-002', amount: 1133, isPaid: false },
        { userId: 'dev-user-003', amount: 1133, isPaid: false },
      ],
      notes: '',
      date: new Date(Date.now() - 1 * 86400000).toISOString(),
      createdBy: 'dev-user-002',
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: 'dev-exp-003',
      groupId: 'dev-group-001',
      description: 'Hotel (2 nights)',
      amount: 24000,
      currency: 'USD',
      category: 'accommodation',
      paidBy: 'dev-user-003',
      splitMethod: 'equal',
      splits: [
        { userId: 'dev-user-001', amount: 8000, isPaid: false },
        { userId: 'dev-user-002', amount: 8000, isPaid: false },
        { userId: 'dev-user-003', amount: 8000, isPaid: false },
      ],
      notes: 'Airbnb downtown',
      date: new Date().toISOString(),
      createdBy: 'dev-user-003',
      createdAt: new Date().toISOString(),
    },
  ],
  'dev-group-002': [
    {
      id: 'dev-exp-004',
      groupId: 'dev-group-002',
      description: 'Groceries',
      amount: 8750,
      currency: 'USD',
      category: 'groceries',
      paidBy: 'dev-user-001',
      splitMethod: 'equal',
      splits: [
        { userId: 'dev-user-001', amount: 4375, isPaid: false },
        { userId: 'dev-user-004', amount: 4375, isPaid: false },
      ],
      notes: '',
      date: new Date(Date.now() - 3 * 86400000).toISOString(),
      createdBy: 'dev-user-001',
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
  ],
};

interface AddExpenseInput {
  groupId: string;
  description: string;
  amount: number; // cents
  currency: CurrencyCode;
  category: CategoryKey;
  paidBy: string;
  splitMethod: 'equal' | 'exact' | 'percentage';
  memberIds: string[];
  exactAmounts?: Record<string, number>;
  percentages?: Record<string, number>;
  date: string;
  notes?: string;
  receiptUrl?: string;
}

interface UpdateExpenseInput extends AddExpenseInput {
  expenseId: string;
}

interface ExpenseState {
  expensesByGroup: Record<string, Expense[]>;
  settlementsByGroup: Record<string, Settlement[]>;
  isLoading: boolean;

  fetchExpenses: (groupId: string) => Promise<void>;
  addExpense: (input: AddExpenseInput) => Promise<Expense>;
  updateExpense: (input: UpdateExpenseInput) => Promise<Expense>;
  deleteExpense: (expenseId: string, groupId: string) => Promise<void>;
  recordSettlement: (groupId: string, fromUserId: string, toUserId: string, amount: number, currency: CurrencyCode, method: string) => Promise<void>;
  getGroupBalances: (groupId: string, members: Array<{ userId: string; displayName: string; avatarUrl?: string }>) => Balance[];
}

export const useExpenseStore = create<ExpenseState>()((set, get) => ({
  expensesByGroup: {},
  settlementsByGroup: {},
  isLoading: false,

  fetchExpenses: async (groupId: string) => {
    if (DEV_SKIP_AUTH) {
      set((state) => ({
        expensesByGroup: {
          ...state.expensesByGroup,
          [groupId]: DEV_MOCK_EXPENSES[groupId] ?? [],
        },
      }));
      return;
    }

    set({ isLoading: true });
    try {
      const { data: expenses, error: expError } = await supabase
        .from('expenses')
        .select('*, expense_splits(*)')
        .eq('group_id', groupId)
        .eq('is_deleted', false)
        .order('date', { ascending: false });

      if (expError) throw expError;

      const { data: settlements, error: settError } = await supabase
        .from('settlements')
        .select('*')
        .eq('group_id', groupId);

      if (settError) throw settError;

      const mapped: Expense[] = (expenses ?? []).map((e) => ({
        id: e.id,
        groupId: e.group_id,
        description: e.description,
        amount: e.amount,
        currency: e.currency,
        category: e.category as CategoryKey,
        paidBy: e.paid_by,
        splitMethod: e.split_method as 'equal' | 'exact' | 'percentage',
        splits: (e.expense_splits ?? []).map((s: any) => ({
          userId: s.user_id,
          amount: s.amount,
          isPaid: s.is_paid,
        })),
        notes: e.notes ?? undefined,
        date: e.date,
        createdBy: e.created_by,
        createdAt: e.created_at,
      }));

      const mappedSettlements: Settlement[] = (settlements ?? []).map((s) => ({
        id: s.id,
        groupId: s.group_id,
        fromUserId: s.from_user_id,
        toUserId: s.to_user_id,
        amount: s.amount,
        currency: s.currency,
        method: s.method,
        createdAt: s.created_at,
      }));

      set((state) => ({
        expensesByGroup: { ...state.expensesByGroup, [groupId]: mapped },
        settlementsByGroup: { ...state.settlementsByGroup, [groupId]: mappedSettlements },
        isLoading: false,
      }));
    } catch (error) {
      console.error('Error fetching expenses:', error);
      set({ isLoading: false });
    }
  },

  addExpense: async (input) => {
    const splits = calculateSplit({
      totalCents: input.amount,
      memberIds: input.memberIds,
      method: input.splitMethod,
      exactAmounts: input.exactAmounts,
      percentages: input.percentages,
    });

    if (DEV_SKIP_AUTH) {
      const newExpense: Expense = {
        id: Crypto.randomUUID(),
        groupId: input.groupId,
        description: input.description,
        amount: input.amount,
        currency: input.currency,
        category: input.category,
        paidBy: input.paidBy,
        splitMethod: input.splitMethod,
        splits: splits.map((s) => ({ userId: s.userId, amount: s.amountCents, isPaid: false })),
        notes: input.notes,
        date: input.date,
        createdBy: 'dev-user-001',
        createdAt: new Date().toISOString(),
      };

      set((state) => ({
        expensesByGroup: {
          ...state.expensesByGroup,
          [input.groupId]: [newExpense, ...(state.expensesByGroup[input.groupId] ?? [])],
        },
      }));
      return newExpense;
    }

    const splitsJson = splits.map((s) => ({
      user_id: s.userId,
      amount: s.amountCents,
    }));

    const { data: expenseId, error } = await supabase.rpc('create_expense_with_splits', {
      p_group_id: input.groupId,
      p_description: input.description,
      p_amount: input.amount,
      p_currency: input.currency,
      p_category: input.category,
      p_paid_by: input.paidBy,
      p_split_method: input.splitMethod,
      p_date: input.date,
      p_notes: input.notes ?? null,
      p_splits: splitsJson,
    });

    if (error) throw error;

    // Refresh expenses for this group
    await get().fetchExpenses(input.groupId);

    return get().expensesByGroup[input.groupId]?.find((e) => e.id === expenseId)!;
  },

  updateExpense: async (input: UpdateExpenseInput) => {
    const splits = calculateSplit({
      totalCents: input.amount,
      memberIds: input.memberIds,
      method: input.splitMethod,
      exactAmounts: input.exactAmounts,
      percentages: input.percentages,
    });

    if (DEV_SKIP_AUTH) {
      const updated: Expense = {
        id: input.expenseId,
        groupId: input.groupId,
        description: input.description,
        amount: input.amount,
        currency: input.currency,
        category: input.category,
        paidBy: input.paidBy,
        splitMethod: input.splitMethod,
        splits: splits.map((s) => ({ userId: s.userId, amount: s.amountCents, isPaid: false })),
        receiptUrl: input.receiptUrl,
        notes: input.notes,
        date: input.date,
        createdBy: 'dev-user-001',
        createdAt: new Date().toISOString(),
      };

      set((state) => ({
        expensesByGroup: {
          ...state.expensesByGroup,
          [input.groupId]: (state.expensesByGroup[input.groupId] ?? []).map((e) =>
            e.id === input.expenseId ? updated : e,
          ),
        },
      }));
      return updated;
    }

    const splitsJson = splits.map((s) => ({
      user_id: s.userId,
      amount: s.amountCents,
    }));

    const { error } = await supabase.rpc('update_expense_with_splits', {
      p_expense_id: input.expenseId,
      p_description: input.description,
      p_amount: input.amount,
      p_currency: input.currency,
      p_category: input.category,
      p_paid_by: input.paidBy,
      p_split_method: input.splitMethod,
      p_date: input.date,
      p_notes: input.notes ?? null,
      p_receipt_url: input.receiptUrl ?? null,
      p_splits: splitsJson,
    });

    if (error) throw error;

    await get().fetchExpenses(input.groupId);
    return get().expensesByGroup[input.groupId]?.find((e) => e.id === input.expenseId)!;
  },

  deleteExpense: async (expenseId: string, groupId: string) => {
    if (DEV_SKIP_AUTH) {
      set((state) => ({
        expensesByGroup: {
          ...state.expensesByGroup,
          [groupId]: (state.expensesByGroup[groupId] ?? []).filter((e) => e.id !== expenseId),
        },
      }));
      return;
    }

    const { error } = await supabase
      .from('expenses')
      .update({ is_deleted: true })
      .eq('id', expenseId);

    if (error) throw error;
    await get().fetchExpenses(groupId);
  },

  recordSettlement: async (groupId, fromUserId, toUserId, amount, currency, method) => {
    if (DEV_SKIP_AUTH) {
      const newSettlement: Settlement = {
        id: Crypto.randomUUID(),
        groupId,
        fromUserId,
        toUserId,
        amount,
        currency,
        method: method as Settlement['method'],
        createdAt: new Date().toISOString(),
      };
      set((state) => ({
        settlementsByGroup: {
          ...state.settlementsByGroup,
          [groupId]: [...(state.settlementsByGroup[groupId] ?? []), newSettlement],
        },
      }));
      return;
    }

    const { error } = await supabase.from('settlements').insert({
      group_id: groupId,
      from_user_id: fromUserId,
      to_user_id: toUserId,
      amount,
      currency,
      method,
    });

    if (error) throw error;
    await get().fetchExpenses(groupId);
  },

  getGroupBalances: (groupId, members) => {
    const expenses = get().expensesByGroup[groupId] ?? [];
    const settlements = get().settlementsByGroup[groupId] ?? [];
    return calculateGroupBalances(expenses, settlements, members);
  },
}));
