import type { Balance, SimplifiedDebt } from '../types/models';

/**
 * Minimize the number of transactions needed to settle all debts.
 *
 * Algorithm:
 * 1. Calculate net balance for each person across all expenses
 * 2. Separate into creditors (positive) and debtors (negative)
 * 3. Greedily match largest debtor to largest creditor
 * 4. Result: at most N-1 transactions (vs N*(N-1)/2 naive)
 */
export function simplifyDebts(balances: Balance[]): SimplifiedDebt[] {
  const debts: SimplifiedDebt[] = [];

  const creditors = balances
    .filter((b) => b.amount > 0)
    .map((b) => ({ ...b }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = balances
    .filter((b) => b.amount < 0)
    .map((b) => ({ ...b, amount: Math.abs(b.amount) }))
    .sort((a, b) => b.amount - a.amount);

  let i = 0;
  let j = 0;
  while (i < creditors.length && j < debtors.length) {
    const amount = Math.min(creditors[i].amount, debtors[j].amount);

    if (amount > 0) {
      debts.push({
        from: {
          userId: debtors[j].userId,
          displayName: debtors[j].displayName,
          avatarUrl: debtors[j].avatarUrl,
        },
        to: {
          userId: creditors[i].userId,
          displayName: creditors[i].displayName,
          avatarUrl: creditors[i].avatarUrl,
        },
        amount,
      });
    }

    creditors[i].amount -= amount;
    debtors[j].amount -= amount;

    if (creditors[i].amount === 0) i++;
    if (debtors[j].amount === 0) j++;
  }

  return debts;
}

/**
 * Calculate per-member balances from expenses and settlements in a group.
 * Positive = others owe this person, Negative = this person owes others.
 */
export function calculateGroupBalances(
  expenses: Array<{ paidBy: string; splits: Array<{ userId: string; amount: number }> }>,
  settlements: Array<{ fromUserId: string; toUserId: string; amount: number }>,
  members: Array<{ userId: string; displayName: string; avatarUrl?: string }>,
): Balance[] {
  const balanceMap = new Map<string, number>();

  // Initialize all members at 0
  for (const m of members) {
    balanceMap.set(m.userId, 0);
  }

  // Process expenses: payer is owed, split members owe
  for (const expense of expenses) {
    for (const split of expense.splits) {
      if (split.userId === expense.paidBy) continue;
      // paidBy is owed this amount
      balanceMap.set(expense.paidBy, (balanceMap.get(expense.paidBy) ?? 0) + split.amount);
      // split user owes this amount
      balanceMap.set(split.userId, (balanceMap.get(split.userId) ?? 0) - split.amount);
    }
  }

  // Process settlements: from pays to
  for (const s of settlements) {
    balanceMap.set(s.fromUserId, (balanceMap.get(s.fromUserId) ?? 0) + s.amount);
    balanceMap.set(s.toUserId, (balanceMap.get(s.toUserId) ?? 0) - s.amount);
  }

  return members.map((m) => ({
    userId: m.userId,
    displayName: m.displayName,
    avatarUrl: m.avatarUrl,
    amount: balanceMap.get(m.userId) ?? 0,
  }));
}
