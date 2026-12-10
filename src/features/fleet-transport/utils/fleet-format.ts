/** Number with up to `digits` decimals, or "-" when missing. */
export function fmtNumber(value: number | null | undefined, digits = 2) {
  if (typeof value !== 'number') return '-';
  return value.toLocaleString(undefined, { maximumFractionDigits: digits });
}

/** Percentage with up to two decimals, or "-" when missing. */
export const fmtPct = (value: number | null | undefined) =>
  typeof value === 'number' ? `${fmtNumber(value)}%` : '-';
