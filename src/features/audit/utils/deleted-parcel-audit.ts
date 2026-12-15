import { reportText } from '@/shared/reporting/report-text';
import type { EntityAuditLog } from '../api';

export type DeletedParcelAuditRow = {
  id: string;
  createdAt: string;
  bookingCode: string;
  trackingCode: string;
  reason: string;
  paymentTotal: number;
  paymentVoided: number;
  allPaymentsVoided: boolean;
};

function getStringValue(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

function getNumberValue(record: Record<string, unknown>, key: string) {
  const value = record[key];
  return typeof value === 'number' ? value : 0;
}

/** Reads booking, reason and payment-void details from soft-delete audit metadata. */
export function mapDeletedAuditRows(data: readonly EntityAuditLog[]): DeletedParcelAuditRow[] {
  return data.map((row) => {
    const metadata =
      row.metadata && typeof row.metadata === 'object'
        ? (row.metadata as Record<string, unknown>)
        : {};
    const paymentSummary =
      metadata.paymentSummary && typeof metadata.paymentSummary === 'object'
        ? (metadata.paymentSummary as Record<string, unknown>)
        : {};
    return {
      id: row.id,
      createdAt: row.createdAt,
      bookingCode: getStringValue(metadata, 'bookingCode') || row.entityLabel || '',
      trackingCode: getStringValue(metadata, 'trackingCode'),
      reason: reportText(getStringValue(metadata, 'reason')),
      paymentTotal: getNumberValue(paymentSummary, 'totalPayments'),
      paymentVoided: getNumberValue(paymentSummary, 'totalVoidedPayments'),
      allPaymentsVoided: Boolean(paymentSummary.allPaymentsVoided),
    };
  });
}

export function paymentDeleteStatus(row: DeletedParcelAuditRow) {
  if (row.paymentTotal === 0) return 'No linked payment';
  return `${row.paymentVoided}/${row.paymentTotal} voided${row.allPaymentsVoided ? ' (all)' : ''}`;
}
