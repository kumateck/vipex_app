import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { runOnHeavyReadPool } from '@/db/request-scope';
import type { CatalogReportDefinition, CatalogReportResponse, CatalogScope } from './types';

/** Most rows one report returns; the page says so when a report is cut off. */
export const CATALOG_ROW_LIMIT = 5000;
/** Longest one report may run in PostgreSQL before it is cancelled. */
export const CATALOG_STATEMENT_TIMEOUT = '20s';

/**
 * Runs the report on the heavy-read pool inside a transaction with a statement timeout, so a slow
 * report fails instead of holding connections the rest of the API needs.
 */
export async function runCatalogReport(
  report: CatalogReportDefinition,
  scope: CatalogScope,
): Promise<CatalogReportResponse> {
  const rows = await runOnHeavyReadPool(() =>
    db.transaction(async (tx) => {
      await tx.execute(
        sql`select set_config('statement_timeout', ${CATALOG_STATEMENT_TIMEOUT}, true)`,
      );
      const result = await tx.execute(
        sql`select * from (${report.query(scope)}) as report_rows limit ${CATALOG_ROW_LIMIT + 1}`,
      );
      return Array.from(result as unknown as Record<string, unknown>[]);
    }),
  );
  return {
    generatedAt: scope.now.toISOString(),
    truncated: rows.length > CATALOG_ROW_LIMIT,
    rowLimit: CATALOG_ROW_LIMIT,
    rows: rows.slice(0, CATALOG_ROW_LIMIT),
  };
}
