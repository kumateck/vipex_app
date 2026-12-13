import { reportText } from '@/shared/reporting/report-text';
import type { EntityAuditLog } from './api';
import { formatDateTime } from '@/lib/dates';

export function formatAuditDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return formatDateTime(date);
}

export function toAuditSearchableText(row: EntityAuditLog) {
  return `${row.action} ${row.message ?? ''}`.toLowerCase();
}

export function isHighRiskAuditLog(row: EntityAuditLog) {
  const text = toAuditSearchableText(row);
  return (
    text.includes('delete') ||
    text.includes('override') ||
    text.includes('reject') ||
    text.includes('failed') ||
    text.includes('suspicious')
  );
}

export function auditRecordLabel(row: EntityAuditLog) {
  if (row.metadata && typeof row.metadata === 'object') {
    const metadata = row.metadata as Record<string, unknown>;
    for (const key of [
      'name',
      'displayName',
      'fullname',
      'bookingCode',
      'trackingCode',
      'manifestCode',
      'referenceNo',
      'receiptNo',
      'settlementNo',
      'vehicleNumber',
      'code',
      'title',
    ]) {
      const value = metadata[key];
      if (
        typeof value === 'string' &&
        value.trim() &&
        value !== row.entityId &&
        reportText(value) !== '—'
      ) {
        return reportText(value);
      }
    }
  }
  return reportText(row.entityLabel);
}
