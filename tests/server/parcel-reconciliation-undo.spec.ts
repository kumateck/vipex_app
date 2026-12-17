import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { closeSql, db } from '@/db/config';
import { parcelReconciliationCases, parcels } from '@/db/schemas';
import {
  ParcelReconciliationActionType,
  ParcelReconciliationCaseStatus,
  ParcelStatus,
} from '@/db/schemas/enums';
import {
  executeParcelReconciliationCaseSvc,
  reverseParcelReconciliationCaseSvc,
} from '@/server/features/shipments/parcel-services';
import {
  createReconciliationUndoFixture,
  type ReconciliationUndoFixture,
} from '../utils/reconciliation-undo-fixture';

const execute = () =>
  executeParcelReconciliationCaseSvc({
    caseId: 'case',
    companyId: 'company',
    actorUserId: 'approver',
  });
const undo = (patch: Partial<Parameters<typeof reverseParcelReconciliationCaseSvc>[0]> = {}) =>
  reverseParcelReconciliationCaseSvc({
    caseId: 'case',
    companyId: 'company',
    actorUserId: 'approver',
    reason: 'Wrong case; customer is waiting',
    restorePayments: false,
    ...patch,
  });

describe.skipIf(process.env.RECONCILIATION_UNDO_TEST !== '1')(
  'undo an executed parcel reconciliation case on isolated PostgreSQL',
  () => {
    let fx: ReconciliationUndoFixture;
    beforeAll(async () => {
      fx = await createReconciliationUndoFixture();
    });
    beforeEach(async () => {
      await fx.reset();
      await fx.seedCase();
    });
    afterAll(async () => {
      await fx?.cleanup();
      await closeSql();
    });

    test('execution records the parcel status, voided payment and unlinked consignment', async () => {
      await execute();
      const execution = (
        (await fx.reconciliationCase()).metadata as { execution: { parcels: unknown } }
      ).execution;
      expect(execution.parcels).toEqual([
        {
          parcelId: 'parcel',
          status: ParcelStatus.ARRIVED_AT_DESTINATION,
          voidedPaymentIds: ['payment'],
          unlinkedConsignmentIds: ['consignment'],
        },
      ]);
    });

    test('undo restores status, consignment and (when asked) payments, once', async () => {
      await execute();
      const result = await undo({ restorePayments: true });
      expect(result).toMatchObject({
        restoredParcelIds: ['parcel'],
        restoredPayments: 1,
        relinkedConsignments: 1,
      });

      const parcel = await fx.parcel();
      expect(parcel).toMatchObject({
        status: ParcelStatus.ARRIVED_AT_DESTINATION,
        isDeleted: false,
        deleteReason: null,
      });
      expect((await fx.payment()).voidedAt).toBeNull();
      expect((await fx.item()).removedAt).toBeNull();
      const reversed = await fx.reconciliationCase();
      expect(reversed.status).toBe(ParcelReconciliationCaseStatus.REVERSED);
      expect((reversed.metadata as { reversal: { reason: string } }).reversal.reason).toBe(
        'Wrong case; customer is waiting',
      );

      await expect(undo()).rejects.toThrow('Only executed cases that have not been undone');
    });

    test('payments stay voided unless restoring them is chosen (refund already made)', async () => {
      await execute();
      const result = await undo();
      expect(result.restoredPayments).toBe(0);
      expect((await fx.payment()).voidedAt).not.toBeNull();
      expect((await fx.parcel()).isDeleted).toBe(false);
    });

    test('legacy cases without a snapshot need a valid chosen status', async () => {
      await execute();
      const row = await fx.reconciliationCase();
      const meta = row.metadata as { execution: Record<string, unknown> };
      delete meta.execution.parcels;
      await db
        .update(parcelReconciliationCases)
        .set({ metadata: meta })
        .where(eq(parcelReconciliationCases.id, 'case'));

      await expect(undo()).rejects.toThrow('choose the status to restore');
      await expect(undo({ restoreStatus: ParcelStatus.DELIVERED_AT_HOME })).rejects.toThrow(
        'choose the status to restore',
      );
      expect((await fx.parcel()).status).toBe(ParcelStatus.CANCELLED);

      await undo({ restoreStatus: ParcelStatus.AWAITING_PICKUP, restorePayments: true });
      expect((await fx.parcel()).status).toBe(ParcelStatus.AWAITING_PICKUP);
      expect((await fx.item()).removedAt).toBeNull();
      expect((await fx.payment()).voidedAt).toBeNull();
    });

    test('refuses when the parcel changed after execution, leaving everything as it was', async () => {
      await execute();
      await db
        .update(parcels)
        .set({ deleteReason: 'Deleted by hand' })
        .where(eq(parcels.id, 'parcel'));
      await expect(undo()).rejects.toThrow('changed after this case was executed');
      expect((await fx.reconciliationCase()).status).toBe(ParcelReconciliationCaseStatus.EXECUTED);
      expect((await fx.item()).removedAt).not.toBeNull();
    });

    test('refuses cases that are not executed', async () => {
      await expect(undo()).rejects.toThrow('Only executed cases');
    });

    test('undoes an amount correction while the parcel is unpaid and unchanged', async () => {
      await db
        .update(parcelReconciliationCases)
        .set({
          actionType: ParcelReconciliationActionType.CORRECT_AMOUNT_IN_ORIGINAL_SESSION,
          status: ParcelReconciliationCaseStatus.EXECUTED,
          executedAt: new Date(),
          originalChargePsw: 4000,
          proposedChargePsw: 3000,
          originalPlannedToBePaidPsw: 0,
          proposedPlannedToBePaidPsw: 0,
        })
        .where(eq(parcelReconciliationCases.id, 'case'));
      await db.update(parcels).set({ chargePsw: 3000 }).where(eq(parcels.id, 'parcel'));

      await expect(undo()).rejects.toThrow('paid since this correction');
      await db.execute(`delete from payments`);
      const result = await undo();
      expect(result.restoredAmounts).toEqual({ chargePsw: 4000, plannedToBePaidPsw: 0 });
      expect((await fx.parcel()).chargePsw).toBe(4000);
    });

    test('the endpoint requires the undo permission and a reason', async () => {
      await execute();
      const body = { reason: 'Wrong case', restorePayments: false };
      expect((await fx.http('reconciliation-cases/case/reverse', body, 'clerk')).status).toBe(403);
      expect(
        (await fx.http('reconciliation-cases/case/reverse', { ...body, reason: 'x' })).status,
      ).toBe(400);
      const ok = await fx.http('reconciliation-cases/case/reverse', body);
      expect(ok.status).toBe(200);
      expect((await fx.parcel()).isDeleted).toBe(false);
    });
  },
);
