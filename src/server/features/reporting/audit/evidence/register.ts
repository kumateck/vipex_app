import { evidenceLabel } from '@/shared/reporting/evidence-labels';
import { reportText } from '@/shared/reporting/report-text';
import { db } from '@/db/config';
import { buildPaginationMeta, normalizePagination } from '@/server/utils/pagination';
import { BadRequest, UnprocessableEntity } from '@/server/utils/http-error';
import { evidenceNames } from './names';
import type { EvidenceScope } from './scope';

const exportLimit = 5_000;
type Cell = string | number | boolean | Date | null;
type Row = Record<string, Cell>;
type Totals = { totalRecords: number };

export type EvidenceTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function csvCell(report: string, key: string, value: Cell) {
  if (value === null) return '';
  if (typeof value === 'number' || typeof value === 'string')
    value = evidenceLabel(report, key, value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  const text = value instanceof Date ? value.toISOString() : value ? reportText(value) : '';
  const safeText = /^(?:\s*[=+@-]|[\t\r\n])/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function evidenceCsv(
  report: string,
  period: { from: string; to: string },
  columns: readonly string[],
  rows: Row[],
) {
  if (rows.length > exportLimit) {
    throw UnprocessableEntity('CSV exports support up to 5,000 records. Narrow the filters.');
  }
  const visible = columns.filter((key) => !/(?:^id|Id)$/.test(key) && key !== 'voidedBy');
  const lines = [
    visible.join(','),
    ...rows.map((row) => visible.map((key) => csvCell(report, key, row[key]!)).join(',')),
  ];
  return new Response(`${lines.join('\r\n')}\r\n`, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${report}-${period.from}-${period.to}.csv"`,
    },
  });
}

export async function getEvidenceRegister<TRow extends Row, TTotals extends Totals>(
  name: string,
  query: { from: string; to: string; page?: number; pageSize?: number; format?: 'json' | 'csv' },
  scope: EvidenceScope,
  load: (
    tx: EvidenceTransaction,
    limit: number,
    offset: number,
  ) => Promise<{
    rows: TRow[];
    totals: TTotals;
    columns: readonly (keyof TRow & string)[];
  }>,
  currency: 'GHS' | null = 'GHS',
) {
  const csv = query.format === 'csv';
  if (csv && (query.page !== undefined || query.pageSize !== undefined)) {
    throw BadRequest('CSV exports use the full filtered period. Remove page and pageSize.');
  }

  const { page, pageSize, offset } = normalizePagination(query);
  const { rows, totals, columns } = await db.transaction(
    async (tx) => {
      const result = await load(tx, csv ? exportLimit + 1 : pageSize, csv ? 0 : offset);
      if (csv && result.totals.totalRecords > exportLimit) {
        throw UnprocessableEntity('CSV exports support up to 5,000 records. Narrow the filters.');
      }
      const columns = await evidenceNames(tx, scope.companyId, result.columns, result.rows);
      return { ...result, columns };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
  if (csv) {
    return evidenceCsv(name, query, columns, rows);
  }

  return {
    period: { from: query.from, to: query.to, branchId: scope.branchId },
    generatedAt: new Date().toISOString(),
    ...(currency ? { currency } : {}),
    data: rows,
    totals,
    meta: {
      ...buildPaginationMeta({ page, pageSize, totalRecords: totals.totalRecords }),
      page,
      hasPreviousPage: page > 1,
    },
  };
}
