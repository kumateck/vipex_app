/** Longest search term the list endpoints use; longer input is cut, not rejected. */
export const MAX_LIST_SEARCH_LENGTH = 100;

/**
 * Turns free text into a bound `ILIKE` "contains" pattern. `%`, `_` and `\` are escaped so they
 * match literally (Postgres uses `\` as the default LIKE escape). Returns null for blank input,
 * so callers can skip the search condition entirely.
 */
export function containsPattern(search: string | null | undefined): string | null {
  const term = search?.trim().slice(0, MAX_LIST_SEARCH_LENGTH);
  if (!term) return null;
  return `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
