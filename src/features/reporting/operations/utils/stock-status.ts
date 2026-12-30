import { ParcelStatus } from '@/db/schemas/enums';
import { PARCEL_STATUS_LABELS } from '../../reports-center/utils/report-labels';
import type { Draft } from '../types';

const waiting = new Set<number>([
  ParcelStatus.ARRIVED_AT_DESTINATION,
  ParcelStatus.CUSTOMER_CONTACTED,
  ParcelStatus.AWAITING_PICKUP,
]);
const all = Object.entries(PARCEL_STATUS_LABELS).map(([id, name]) => ({ id, name }));
const pickup = all.filter((row) => waiting.has(Number(row.id)));

export function stockStatusOptions(waitingOnly: boolean) {
  return waitingOnly ? pickup : all;
}

export function stockStatusQuery(draft: Draft) {
  return { byStatus: true, waitingOnly: draft.waitingOnly, status: draft.status };
}

export function stockStatusChange(previous: Draft, change: Partial<Draft>) {
  if (change.waitingOnly && previous.status !== undefined && !waiting.has(previous.status))
    return { ...change, status: undefined };
  return change;
}
