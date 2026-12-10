import type { VisibilityState } from './engine';

const VERSION = 'v1';

export function columnVisibilityKey(tableId: string): string {
  return `vx-table:${tableId}:${VERSION}`;
}

/** Saved hidden/shown columns for a table. Corrupt or unavailable storage gives no overrides. */
export function readColumnVisibility(
  tableId: string,
  storage: Storage | undefined,
): VisibilityState {
  try {
    const raw = storage?.getItem(columnVisibilityKey(tableId));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: VisibilityState = {};
    for (const [id, visible] of Object.entries(parsed)) {
      if (typeof visible === 'boolean') result[id] = visible;
    }
    return result;
  } catch {
    return {};
  }
}

export function writeColumnVisibility(
  tableId: string,
  visibility: VisibilityState,
  storage: Storage | undefined,
): void {
  try {
    const key = columnVisibilityKey(tableId);
    if (Object.keys(visibility).length === 0) storage?.removeItem(key);
    else storage?.setItem(key, JSON.stringify(visibility));
  } catch {
    // Private browsing, quota or disabled storage: the choice simply is not remembered.
  }
}

/** The browser's localStorage, or undefined where it cannot be used. */
export function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
