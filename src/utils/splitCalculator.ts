/**
 * ALL AMOUNTS IN CENTS (integers). Never use floating point for money.
 */

interface SplitInput {
  totalCents: number;
  memberIds: string[];
  method: 'equal' | 'exact' | 'percentage';
  exactAmounts?: Record<string, number>;    // userId -> cents
  percentages?: Record<string, number>;      // userId -> percentage (e.g. 60, 40)
}

interface SplitResult {
  userId: string;
  amountCents: number;
}

export function calculateSplit(input: SplitInput): SplitResult[] {
  // ─── EXACT SPLIT ──────────────────────────────────────────
  if (input.method === 'exact' && input.exactAmounts) {
    return input.memberIds.map((id) => ({
      userId: id,
      amountCents: input.exactAmounts![id] || 0,
    }));
  }

  // ─── PERCENTAGE SPLIT ─────────────────────────────────────
  if (input.method === 'percentage' && input.percentages) {
    const rawAmounts = input.memberIds.map((id) => ({
      userId: id,
      raw: (input.totalCents * (input.percentages![id] || 0)) / 100,
    }));

    const floored = rawAmounts.map((r) => ({
      userId: r.userId,
      amountCents: Math.floor(r.raw),
      remainder: r.raw - Math.floor(r.raw),
    }));

    const totalFloored = floored.reduce((sum, f) => sum + f.amountCents, 0);
    let remaining = input.totalCents - totalFloored;

    const sorted = [...floored].sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < remaining; i++) {
      sorted[i].amountCents += 1;
    }

    return input.memberIds.map((id) => ({
      userId: id,
      amountCents: sorted.find((s) => s.userId === id)!.amountCents,
    }));
  }

  // ─── EQUAL SPLIT (default) ────────────────────────────────
  const count = input.memberIds.length;
  const base = Math.floor(input.totalCents / count);
  const remainder = input.totalCents - base * count;

  return input.memberIds.map((id, index) => ({
    userId: id,
    amountCents: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Returns remaining cents for exact split. 0 = balanced.
 * Positive = remaining to assign, Negative = over-assigned.
 */
export function getExactSplitDifference(
  totalCents: number,
  splits: Record<string, number>,
): number {
  const splitTotal = Object.values(splits).reduce((sum, amt) => sum + amt, 0);
  return totalCents - splitTotal;
}

/**
 * Returns remaining percentage. 0 = balanced (100%).
 * Positive = remaining, Negative = over.
 */
export function getPercentageSplitDifference(
  percentages: Record<string, number>,
): number {
  const total = Object.values(percentages).reduce((sum, pct) => sum + pct, 0);
  return 100 - total;
}
