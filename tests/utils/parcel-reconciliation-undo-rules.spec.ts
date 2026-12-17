import { describe, expect, test } from 'bun:test';
import { ParcelStatus } from '@/db/schemas/enums';
import {
  hasReversalRecord,
  readExecutionRecord,
  readReversalRecord,
  resolveRestoreStatus,
} from '@/server/features/shipments/parcel-services/reconciliation-reverse-rules';

const snapshot = {
  parcelId: 'p1',
  status: ParcelStatus.DISPATCHED,
  voidedPaymentIds: ['pay1'],
  unlinkedConsignmentIds: ['c1'],
};

describe('reconciliation undo rules', () => {
  test('reads recorded snapshots and treats older executions as legacy', () => {
    expect(
      readExecutionRecord({ execution: { touchedParcelIds: ['p1'], parcels: [snapshot] } }),
    ).toEqual({
      touchedParcelIds: ['p1'],
      parcels: [snapshot],
    });
    expect(readExecutionRecord({ execution: { touchedParcelIds: ['p1'] } })).toEqual({
      touchedParcelIds: ['p1'],
      parcels: null,
    });
    expect(
      readExecutionRecord({
        execution: { touchedParcelIds: ['p1'], parcels: [{ parcelId: 'p1' }] },
      })?.parcels,
    ).toBeNull();
    expect(readExecutionRecord(null)).toBeNull();
    expect(readExecutionRecord({ execution: {} })).toBeNull();
  });

  test('recorded status wins; a chosen status must be an active one', () => {
    expect(resolveRestoreStatus(snapshot, ParcelStatus.CREATED)).toBe(ParcelStatus.DISPATCHED);
    expect(resolveRestoreStatus({ ...snapshot, status: ParcelStatus.CANCELLED }, 3)).toBeNull();
    expect(resolveRestoreStatus(null, ParcelStatus.ARRIVED_AT_DESTINATION)).toBe(
      ParcelStatus.ARRIVED_AT_DESTINATION,
    );
    expect(resolveRestoreStatus(null, ParcelStatus.DELIVERED_BY_OFFICE)).toBeNull();
    expect(resolveRestoreStatus(null, ParcelStatus.CANCELLED)).toBeNull();
    expect(resolveRestoreStatus(null, null)).toBeNull();
  });

  test('recognises reversals from the app and from the emergency script', () => {
    const app = {
      reversal: { reversedAt: '2026-12-17T10:00:00.000Z', reversedBy: 'u1', reason: 'Wrong' },
    };
    const script = { reversal: { revertedAt: '2026-12-17T11:43:19.585Z', reason: 'Wrong case' } };
    expect(hasReversalRecord(app)).toBe(true);
    expect(hasReversalRecord(script)).toBe(true);
    expect(hasReversalRecord({ execution: {} })).toBe(false);
    expect(readReversalRecord(app)).toEqual({
      at: new Date(app.reversal.reversedAt),
      by: 'u1',
      reason: 'Wrong',
    });
    expect(readReversalRecord(script)?.at).toEqual(new Date(script.reversal.revertedAt));
    expect(readReversalRecord(script)?.by).toBeNull();
  });
});
