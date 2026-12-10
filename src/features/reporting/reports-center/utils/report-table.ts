import type { ReportColumnGroup } from '../types/reports-center.types';

export interface ReportTableRow {
  id: string;
  cells: readonly string[];
}

/** One screen column: a single source column, or a labelled group of them. */
export interface ReportColumnPlan {
  id: string;
  header: string;
  /** Indexes into the section headers and row cells, in line order. */
  fields: number[];
  grouped: boolean;
}

/**
 * Screen columns for a section. A group takes the place of its leftmost field; columns not in any
 * group stay on their own, in their original order. Unknown group fields are ignored.
 */
export function planReportColumns(
  headers: readonly string[],
  groups: readonly ReportColumnGroup[] = [],
): ReportColumnPlan[] {
  const owner = new Map<number, ReportColumnGroup>();
  for (const group of groups) {
    for (const field of group.fields) {
      const index = headers.indexOf(field);
      if (index >= 0 && !owner.has(index)) owner.set(index, group);
    }
  }
  const placed = new Set<ReportColumnGroup>();
  const plan: ReportColumnPlan[] = [];
  headers.forEach((header, index) => {
    const group = owner.get(index);
    if (!group) {
      plan.push({ id: `c${index}`, header, fields: [index], grouped: false });
      return;
    }
    if (placed.has(group)) return;
    placed.add(group);
    const fields = group.fields
      .map((field) => headers.indexOf(field))
      .filter((fieldIndex) => fieldIndex >= 0 && owner.get(fieldIndex) === group);
    plan.push({ id: `g${index}`, header: group.header, fields, grouped: true });
  });
  return plan;
}

export function toReportTableRows(rows: readonly (readonly string[])[]): ReportTableRow[] {
  return rows.map((cells, index) => ({ id: String(index), cells }));
}

const NUMERIC = /^-?(?:[A-Z]{0,3}[^\w\s])?\s?-?[\d,]*\.?\d+\s*%?$/u;

/**
 * Sort value of a formatted cell: amounts, counts and percentages sort as numbers, "-" sorts as
 * empty, everything else as text.
 */
export function reportSortValue(text: string | undefined): string | number | undefined {
  if (text === undefined || text === '' || text === '-') return undefined;
  if (!NUMERIC.test(text)) return text.toLowerCase();
  const negative = text.trim().startsWith('-') || /[^\d]-\d/.test(text);
  const digits = text.replace(/[^\d.]/g, '');
  const value = Number(digits);
  if (Number.isNaN(value)) return text.toLowerCase();
  return negative ? -value : value;
}
