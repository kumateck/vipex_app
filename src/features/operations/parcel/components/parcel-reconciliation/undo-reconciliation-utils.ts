import { ParcelReconciliationActionType, ParcelReconciliationCaseStatus } from '@/db/schemas/enums';
import type { ParcelReconciliationCaseRow } from '../../api/parcel.api';

function hasRecord(metadata: unknown, key: 'reversal' | 'execution') {
  return Boolean(
    metadata && typeof metadata === 'object' && (metadata as Record<string, unknown>)[key],
  );
}

/** Executed and not yet undone (also catches cases undone by the emergency script). */
export function canUndoReconciliationCase(row: ParcelReconciliationCaseRow) {
  return (
    row.status === ParcelReconciliationCaseStatus.EXECUTED && !hasRecord(row.metadata, 'reversal')
  );
}

export function isAmountCorrectionCase(row: ParcelReconciliationCaseRow | null) {
  return row?.actionType === ParcelReconciliationActionType.CORRECT_AMOUNT_IN_ORIGINAL_SESSION;
}

/** Cases executed before the parcel status was recorded need the status chosen by hand. */
export function undoNeedsRestoreStatus(row: ParcelReconciliationCaseRow | null) {
  if (!row || isAmountCorrectionCase(row)) return false;
  const execution = hasRecord(row.metadata, 'execution')
    ? (row.metadata as { execution: { parcels?: unknown } }).execution
    : null;
  return !Array.isArray(execution?.parcels);
}
