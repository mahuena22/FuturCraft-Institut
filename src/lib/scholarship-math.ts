// Pure helpers for scholarship (bourse) calculations — unit-testable

/** Bourse Pour Elles: every scholarship student pays this fixed amount, whatever the formation. */
export const BOURSE_POUR_ELLES_PAYABLE = 100000;
export const BOURSE_POUR_ELLES_LABEL = "Bourse Pour Elles";

/** Bourse Pour Elles is only available for these 3 tracks. */
export const BOURSE_POUR_ELLES_ELIGIBLE = [
  { slug: "developpement-web-fullstack", label: "Développement Web" },
  { slug: "photographie-cadrage-et-montage-video", label: "Audiovisuel" },
  { slug: "maintenance-informatique-et-reseau", label: "Cybersécurité / Réseau informatique" },
] as const;

export function isBoursePourEllesEligible(slug: string | null | undefined): boolean {
  if (!slug) return false;
  return BOURSE_POUR_ELLES_ELIGIBLE.some((f) => f.slug === slug);
}

export function boursePourEllesEligibleLabels(): string {
  return BOURSE_POUR_ELLES_ELIGIBLE.map((f) => f.label).join(", ");
}

function safeNonNegative(v: number): number {
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

/** Amount covered by a scholarship percentage of the total (legacy). */
export function computeScholarshipAmount(totalAmount: number, percent: number): number {
  const safeTotal = safeNonNegative(totalAmount);
  const safePercent = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  return Math.round((safeTotal * safePercent) / 100);
}

/** Legacy remaining-after-percent calculation. */
export function computeRemainingAfterScholarship(
  totalAmount: number,
  paidAmount: number,
  percent: number
): { scholarshipAmount: number; newRemaining: number } {
  const scholarshipAmount = computeScholarshipAmount(totalAmount, percent);
  const newRemaining = Math.max(0, safeNonNegative(totalAmount) - safeNonNegative(paidAmount) - scholarshipAmount);
  return { scholarshipAmount, newRemaining };
}

/** Fixed-amount scholarship (Bourse Pour Elles): the student only pays `payable`. */
export function computeFixedScholarship(
  totalAmount: number,
  paidAmount: number,
  payable: number = BOURSE_POUR_ELLES_PAYABLE
): { scholarshipAmount: number; newRemaining: number; payable: number } {
  const safeTotal = safeNonNegative(totalAmount);
  const safePaid = safeNonNegative(paidAmount);
  const safePayable = safeNonNegative(payable);
  const scholarshipAmount = Math.max(0, safeTotal - safePayable);
  // A student never pays more than the total, even if the fixed amount is higher.
  const effectivePayable = Math.min(safeTotal, safePayable);
  const newRemaining = Math.max(0, effectivePayable - safePaid);
  return { scholarshipAmount, newRemaining, payable: effectivePayable };
}

/** Splits an amount into n installments; the last absorbs rounding remainder. */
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
