import { sql, type SQL } from 'drizzle-orm';
import type { CatalogScope } from './types';

/** `AND <column> = <branch>` when the scope has a branch. */
export const branchIs = (column: SQL, scope: CatalogScope) =>
  scope.branchId ? sql` AND ${column} = ${scope.branchId}` : sql``;

/** `AND <column> = <value>` when the value is set. */
export const equalsIf = (column: SQL, value: string | null) =>
  value ? sql` AND ${column} = ${value}` : sql``;

/** `AND <column>` within the scope's date range (timestamps; start inclusive, end exclusive). */
export const within = (column: SQL, scope: CatalogScope) =>
  sql` AND ${column} >= ${scope.from!.toISOString()}::timestamp AND ${column} < ${scope.until!.toISOString()}::timestamp`;

/** ISO date text (`YYYY-MM-DD`) of a timestamp column, or null. */
export const day = (column: SQL) => sql`to_char(${column}, 'YYYY-MM-DD')`;

/** ISO timestamp text of a timestamp column, or null. */
export const stamp = (column: SQL) => sql`to_char(${column}, 'YYYY-MM-DD"T"HH24:MI:SS')`;
