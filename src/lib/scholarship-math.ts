// Pure helpers for scholarship (bourse) calculations — unit-testable

function safeNonNegative(v: number): number {
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

/**
 * Amount covered by a scholarship percentage of the total.
 */
export function computeScholarshipAmount(totalAmount: number, percent: number): number {
  const safeTotal = safeNonNegative(totalAmount);
  const safePercent = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  return Math.round((safeTotal * safePercent) / 100);
}

/**
 * New remaining balance after scholarship, never negative.
 */
export function computeRemainingAfterScholarship(
  totalAmount: number,
  paidAmount: number,
  percent: number
): { scholarshipAmount: number; newRemaining: number } {
  const scholarshipAmount = computeScholarshipAmount(totalAmount, percent);
  const newRemaining = Math.max(0, safeNonNegative(totalAmount) - safeNonNegative(paidAmount) - scholarshipAmount);
  return { scholarshipAmount, newRemaining };
}

/**
 * Splits an amount into n installments; the last absorbs rounding remainder.
 */
export function buildInstallments(amount: number, count: number): number[] {
  const safeAmount = Math.round(safeNonNegative(amount));
  const n = Number.isFinite(count) && count >= 1 ? Math.floor(count) : 1;
  if (safeAmount === 0) return [];
  const base = Math.floor(safeAmount / n);
  const installments: number[] = [];
  let assigned = 0;
  for (let i = 1; i <= n; i++) {
    if (i === n) {
      installments.push(safeAmount - assigned);
    } else {
      installments.push(base);
      assigned += base;
    }
  }
  return installments;
}
