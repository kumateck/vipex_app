import { ParcelStatus } from '@/db/schemas/enums';
import { RESTORABLE_PARCEL_STATUSES } from '@/shared/shipments/reconciliation-restorable-statuses';

/** What execution changed on one parcel; stored in case metadata.execution.parcels. */
export type ReconciliationParcelSnapshot = {
  parcelId: string;
  status: number;
  voidedPaymentIds: string[];
  unlinkedConsignmentIds: string[];
};

export type ReconciliationExecutionRecord = {
  touchedParcelIds: string[];
  /** Missing on cases executed before snapshots were recorded (legacy). */
  parcels: ReconciliationParcelSnapshot[] | null;
};

export function isRestorableParcelStatus(status: unknown): status is number {
  return typeof status === 'number' && RESTORABLE_PARCEL_STATUSES.includes(status);
}

export function reconciliationDeleteReasonPrefix(caseId: string) {
  return `Reconciliation case ${caseId}:`;
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

function readSnapshot(value: unknown): ReconciliationParcelSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  if (typeof row.parcelId !== 'string' || typeof row.status !== 'number') return null;
  if (!isStringArray(row.voidedPaymentIds) || !isStringArray(row.unlinkedConsignmentIds)) {
    return null;
  }
  return {
    parcelId: row.parcelId,
    status: row.status,
    voidedPaymentIds: row.voidedPaymentIds,
    unlinkedConsignmentIds: row.unlinkedConsignmentIds,
  };
}

/** Reads metadata.execution; null when the case never recorded which parcels it cancelled. */
export function readExecutionRecord(metadata: unknown): ReconciliationExecutionRecord | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const execution = (metadata as Record<string, unknown>).execution;
  if (!execution || typeof execution !== 'object') return null;
  const record = execution as Record<string, unknown>;
  if (!isStringArray(record.touchedParcelIds)) return null;
  if (!Array.isArray(record.parcels))
    return { touchedParcelIds: record.touchedParcelIds, parcels: null };
  const parcels = record.parcels.map(readSnapshot);
  return {
    touchedParcelIds: record.touchedParcelIds,
    parcels: parcels.every((row) => row !== null) ? parcels : null,
  };
}

/** When, by whom and why a case was undone; also reads the emergency script's shape. */
export function readReversalRecord(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return null;
  const reversal = (metadata as Record<string, unknown>).reversal;
  if (!reversal || typeof reversal !== 'object') return null;
  const row = reversal as Record<string, unknown>;
  const at = row.reversedAt ?? row.revertedAt;
  const date = typeof at === 'string' ? new Date(at) : null;
  return {
    at: date && !Number.isNaN(date.getTime()) ? date : null,
    by: typeof row.reversedBy === 'string' ? row.reversedBy : null,
    reason: typeof row.reason === 'string' ? row.reason : null,
  };
}

/** True once the case has been undone, in the app or by the emergency script. */
export function hasReversalRecord(metadata: unknown) {
  return Boolean(
    metadata && typeof metadata === 'object' && (metadata as Record<string, unknown>).reversal,
  );
}

/** Execution never runs on these, so a snapshot holding one is corrupt. */
const NEVER_SNAPSHOT_STATUSES: readonly number[] = [
  ParcelStatus.CANCELLED,
  ParcelStatus.DELIVERED_BY_OFFICE,
  ParcelStatus.DELIVERED_AT_HOME,
  ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
];

/** The recorded status wins; legacy cases need a status chosen by the reverser. */
export function resolveRestoreStatus(
  snapshot: ReconciliationParcelSnapshot | null,
  chosenStatus: number | null | undefined,
): number | null {
  if (snapshot) return NEVER_SNAPSHOT_STATUSES.includes(snapshot.status) ? null : snapshot.status;
  return isRestorableParcelStatus(chosenStatus) ? chosenStatus : null;
}
