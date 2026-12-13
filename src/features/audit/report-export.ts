import { reportText } from '@/shared/reporting/report-text';
import { downloadCsv } from '@/features/dashboard/utils/export-csv';
import type { EntityAuditLog } from './api';
import { auditRecordLabel, formatAuditDateTime } from './report-utils';

export function exportAuditLogsCsv(filenamePrefix: string, rows: EntityAuditLog[]) {
  const today = new Date().toISOString().slice(0, 10);
  downloadCsv(
    `${filenamePrefix}-${today}.csv`,
    ['Time', 'User', 'Module', 'Action', 'Reference', 'Message'],
    rows.map((row) => [
      formatAuditDateTime(row.createdAt),
      reportText(row.actorUserName),
      row.entityType,
      row.action,
      auditRecordLabel(row),
      reportText(row.message),
    ]),
  );
}
