import { describe, expect, test } from 'bun:test';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, parcelReturnHandovers, parcels, ParcelStatus, payments } from '@/db/schemas';
import { getCurrentActiveSessionSummarySvc } from '@/server/features/cashiers/service';
import { reverseParcelDeliverySvc } from '@/server/features/shipments/parcel-delivery-reversal.service';
import { listParcelsCtrl } from '@/server/features/shipments/parcels.controller';
import { returnParcelToSourceSvc } from '@/server/features/shipments/return-to-source.service';
import { listSenderReturns } from '@/server/features/shipments/sender-returns/repository';
import {
  deliverReturnToSender,
  receiveSenderReturn,
} from '@/server/features/shipments/sender-returns/service';
import type { SenderReturnView } from '@/shared/shipments/sender-return';
import {
  senderReturnSignature as signatureImage,
  useSenderReturnContext,
} from '../utils/sender-return-test-context';

describe('reversing a return delivered to the original sender', () => {
  const context = useSenderReturnContext();

  test.each([
    { paidPsw: 1000, principalPsw: 0, returnFeePsw: 0, view: 'pickup' },
    { paidPsw: 1000, principalPsw: 0, returnFeePsw: 500, view: 'cashier' },
    { paidPsw: 400, principalPsw: 600, returnFeePsw: 500, view: 'cashier' },
  ] as const)(
    'restores the awaiting-handover state for %j',
    async ({ paidPsw, principalPsw, returnFeePsw, view }) => {
      const { fixture, destinationId } = context;
      const actor = {
        companyId: fixture.companyId,
        branchId: fixture.branchId,
        actorId: fixture.actor,
      };
      const parcel = await fixture.parcel(undefined, {
        status: ParcelStatus.ARRIVED_AT_DESTINATION,
        destinationId,
      });
      await db
        .update(parcels)
        .set({ plannedToBePaidPsw: principalPsw })
        .where(eq(parcels.id, parcel.id));
      const [earlier] = await db
        .insert(payments)
        .values({
          companyId: actor.companyId,
          branchId: actor.branchId,
          parcelId: parcel.id,
          cashierUserId: fixture.newPicker,
          grossAmountPsw: paidPsw,
          netAmountPsw: paidPsw,
          vatPsw: 0,
          getfundPsw: 0,
          nhilPsw: 0,
          covidPsw: 0,
          taxTotalPsw: 0,
        })
        .returning({ id: payments.id });
      const { returnTag } = await returnParcelToSourceSvc({
        parcelId: parcel.id,
        companyId: actor.companyId,
        branchId: destinationId,
        actorUserId: actor.actorId,
        reason: 'Original sender requested the return',
        returnChargeCedis: returnFeePsw / 100,
      });
      await receiveSenderReturn(actor, parcel.id, returnTag);

      const deliver = () =>
        deliverReturnToSender(actor, {
          parcelId: parcel.id,
          senderId: parcel.senderId,
          view,
          signatureImage,
          senderIdentityVerified: true,
          principalPsw,
          returnFeePsw,
        });
      const reverse = (branchId: string) =>
        reverseParcelDeliverySvc({
          parcelId: parcel.id,
          companyId: actor.companyId,
          branchId,
          actorUserId: actor.actorId,
          reason: 'Delivered to sender by mistake',
        });
      const candidates = async (branchId: string) =>
        (
          await listParcelsCtrl({
            search: parcel.bookingCode,
            filters: { companyId: actor.companyId, deliveryReversalBranchId: branchId },
          })
        ).data;
      const queue = async (queueView: SenderReturnView) =>
        (
          await listSenderReturns({
            ...actor,
            view: queueView,
            page: 1,
            search: parcel.bookingCode,
          })
        ).data;
      const sales = async () =>
        (await getCurrentActiveSessionSummarySvc({
          cashierId: actor.actorId,
          branchId: actor.branchId,
          mode: 'receiver',
        }))!.totalSalesPsw;

      const salesBefore = await sales();
      expect(await candidates(actor.branchId)).toHaveLength(0);
      await deliver();
      expect(await candidates(actor.branchId)).toHaveLength(1);
      expect(await candidates(destinationId)).toHaveLength(0);
      await expect(reverse(destinationId)).rejects.toMatchObject({ status: 409 });

      const paymentCount = Number(principalPsw > 0) + Number(returnFeePsw > 0);
      await expect(reverse(actor.branchId)).resolves.toEqual({
        id: parcel.id,
        status: ParcelStatus.RETURN_TO_SOURCE,
        voidedPaymentCount: paymentCount,
        plannedToBePaidPsw: principalPsw,
      });
      await expect(reverse(actor.branchId)).rejects.toThrow();

      const [saved] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
      expect(saved).toMatchObject({
        status: ParcelStatus.RETURN_TO_SOURCE,
        confirmedAt: null,
        confirmedBy: null,
        returnTag,
        returnChargePsw: returnFeePsw,
        plannedToBePaidPsw: principalPsw,
      });
      const [handover] = await db
        .select()
        .from(parcelReturnHandovers)
        .where(eq(parcelReturnHandovers.parcelId, parcel.id));
      expect(handover?.arrivedAt).toBeInstanceOf(Date);
      expect(handover).toMatchObject({ deliveredAt: null, signatureImage: null });
      const rows = await db.select().from(payments).where(eq(payments.parcelId, parcel.id));
      expect(rows.filter((row) => !row.voidedAt).map((row) => row.id)).toEqual([earlier!.id]);
      expect(await sales()).toBe(salesBefore);
      expect(await candidates(actor.branchId)).toHaveLength(0);
      expect(await queue('history')).toHaveLength(0);
      expect(await queue('received')).toHaveLength(1);
      expect(await queue(view)).toMatchObject([{ id: parcel.id, principalPsw, returnFeePsw }]);
      const [audit] = await db
        .select({ metadata: auditLogs.metadata })
        .from(auditLogs)
        .where(
          and(eq(auditLogs.entityId, parcel.id), eq(auditLogs.action, 'PARCEL_DELIVERY_REVERSED')),
        );
      expect(audit?.metadata).toMatchObject({
        reason: 'Delivered to sender by mistake',
        previousHandover: { senderId: parcel.senderId, signatureImage },
      });

      await expect(deliver()).resolves.toMatchObject({ alreadyDelivered: false });
      expect(await sales()).toBe(salesBefore + principalPsw + returnFeePsw);
      expect(await queue('history')).toHaveLength(1);
    },
  );
});
