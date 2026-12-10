import { useMemo, useState } from 'react';

/** Rows whose text contains every word of `term`, ignoring case and extra spaces. */
export function matchRows<TRow>(
  rows: readonly TRow[],
  term: string,
  toText: (row: TRow) => string,
): readonly TRow[] {
  const words = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((row) => {
    const text = toText(row).toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** Search for lists loaded whole. Returns the rows to show and the search state for `FilterBar`. */
export function useClientSearch<TRow>(rows: readonly TRow[], toText: (row: TRow) => string) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => matchRows(rows, search, toText), [rows, search, toText]);
  return { rows: filtered, search, setSearch, searching: search.trim() !== '' };
}
