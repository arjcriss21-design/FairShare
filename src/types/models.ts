import type { CategoryKey } from '../config/theme';

// ─── CORE TYPES ─────────────────────────────────────────────

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'AUD' | 'CAD' | 'JPY' | 'SGD';

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  defaultCurrency: CurrencyCode;
  isPro: boolean;
  proExpiresAt?: string;
  isEarlyAdopter: boolean;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  emoji: string;
  currency: CurrencyCode;
  members: GroupMember[];
  simplifyDebts: boolean;
  shareCode: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupMember {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  role: 'admin' | 'member';
  joinedAt: string;
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: number; // ALWAYS stored in cents (integer)
  currency: CurrencyCode;
  category: CategoryKey;
  paidBy: string;
  splitMethod: 'equal' | 'exact' | 'percentage';
  splits: ExpenseSplit[];
  receiptUrl?: string;            // Photo URL in Supabase Storage (optional)
  notes?: string;
  date: string;
  createdBy: string;
  createdAt: string;
}

export interface ExpenseSplit {
  userId: string;
  amount: number; // In cents
  isPaid: boolean;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number; // In cents
  currency: CurrencyCode;
  method: 'cash' | 'upi' | 'paypal' | 'venmo' | 'applepay' | 'other';
  createdAt: string;
}

// ─── COMPUTED TYPES ─────────────────────────────────────────

export interface Balance {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  amount: number; // Positive = owed TO you, Negative = you OWE
}

export interface SimplifiedDebt {
  from: { userId: string; displayName: string; avatarUrl?: string };
  to: { userId: string; displayName: string; avatarUrl?: string };
  amount: number;
}

// ─── ACTIVITY (for Activities tab + home feed) ────────────

export type ActivityType =
  | 'expense_added'
  | 'expense_edited'
  | 'expense_deleted'
  | 'settlement'
  | 'member_joined'
  | 'member_left'
  | 'comment_added'
  | 'reminder_sent';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  actorId: string;
  actorName: string;
  actorAvatarUrl?: string;
  groupId: string;
  groupName: string;
  groupEmoji: string;
  expenseId?: string;
  metadata: Record<string, any>;  // Type-specific details (amounts, descriptions, etc.)
  createdAt: string;
}

// ─── EXPENSE COMMENT ───────────────────────────────────────

export interface ExpenseComment {
  id: string;
  expenseId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  text: string;
  createdAt: string;
}

// ─── IMPORT JOB (for Splitwise CSV tracking) ───────────────

export interface ImportJob {
  id: string;
  userId: string;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  totalRows?: number;
  processedRows?: number;
  errorMessage?: string;
  createdAt: string;
}
