import { getSenderReturnReceipt } from '@/server/features/shipments/sender-returns/receipt';
import { beforeAll, describe, expect, test } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  auditLogs,
  bookings,
  CashierType,
  parcelReturnHandovers,
  parcels,
  ParcelStatus,
  payments,
  Payer,
  PaymentComponent,
} from '@/db/schemas';
import type { SenderReturnView } from '@/shared/shipments/sender-return';
import { returnParcelToSourceSvc } from '@/server/features/shipments/return-to-source.service';
import { updateParcelSvc } from '@/server/features/shipments/parcel-services/update';
import { getCurrentActiveSessionSummarySvc } from '@/server/features/cashiers/service';
import { getDailyCashierSalesReportSvc } from '@/server/features/reporting/service';
import { listSenderReturns } from '@/server/features/shipments/sender-returns/repository';
import {
  deliverReturnToSender,
  receiveSenderReturn,
} from '@/server/features/shipments/sender-returns/service';
import {
  senderReturnSignature as signatureImage,
  useSenderReturnContext,
} from '../utils/sender-return-test-context';

describe('return to the original sender', () => {
  const context = useSenderReturnContext();
  const { destinationId } = context;
  let fixture: typeof context.fixture;
  let sessionId: string;
  beforeAll(() => {
    ({ fixture, sessionId } = context);
  });
  const scope = () => ({
    companyId: fixture.companyId,
    branchId: fixture.branchId,
    actorId: fixture.actor,
  });
  test.each([
    { paidPsw: 1000, principalPsw: 0, initialChargePsw: 0, addedChargePsw: 0, view: 'pickup' },
    { paidPsw: 1000, principalPsw: 0, initialChargePsw: 0, addedChargePsw: 500, view: 'cashier' },
    { paidPsw: 0, principalPsw: 1000, initialChargePsw: 0, addedChargePsw: 0, view: 'cashier' },
    {
      paidPsw: 400,
      principalPsw: 600,
      initialChargePsw: 500,
      addedChargePsw: 325,
      view: 'cashier',
    },
  ] as const)(
    'completes the %j return on the original record',
    async ({ paidPsw, principalPsw, initialChargePsw, addedChargePsw, view }) => {
      const returnFeePsw = initialChargePsw + addedChargePsw;
      const parcel = await fixture.parcel(undefined, {
        status: ParcelStatus.ARRIVED_AT_DESTINATION,
        destinationId,
      });
      const actor = scope();
      await db
        .update(parcels)
        .set({ plannedToBePaidPsw: principalPsw })
        .where(eq(parcels.id, parcel.id));
      if (paidPsw) {
        await db.insert(payments).values({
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
        });
      }
      const returned = await returnParcelToSourceSvc({
        parcelId: parcel.id,
        companyId: actor.companyId,
        branchId: destinationId,
        actorUserId: actor.actorId,
        reason: 'Original sender requested the return',
        returnChargeCedis: initialChargePsw / 100,
      });
      await expect(
        updateParcelSvc(parcel.id, { status: ParcelStatus.RETURNED_TO_SENDER }, actor.actorId),
      ).rejects.toThrow('source branch handover');
      const delivery = {
        parcelId: parcel.id,
        senderId: parcel.senderId,
        view,
        signatureImage,
        senderIdentityVerified: true as const,
        principalPsw,
        returnFeePsw,
      };
      await expect(deliverReturnToSender(actor, delivery)).rejects.toThrow('Receive the return');
      await expect(
        receiveSenderReturn({ ...actor, branchId: destinationId }, parcel.id, returned.returnTag),
      ).rejects.toMatchObject({ status: 404 });
      await expect(
        receiveSenderReturn(actor, parcel.id, 'RT-WRONG', addedChargePsw),
      ).rejects.toMatchObject({
        status: 400,
      });
      const query = (view: SenderReturnView) =>
        listSenderReturns({ ...actor, view, page: 1, search: parcel.bookingCode });
      expect((await query('incoming')).data).toHaveLength(1);
      const arrivals = await Promise.all([
        receiveSenderReturn(actor, parcel.id, returned.returnTag, addedChargePsw || undefined),
        receiveSenderReturn(actor, parcel.id, returned.returnTag, addedChargePsw || undefined),
      ]);
      expect(arrivals.map(({ alreadyReceived }) => alreadyReceived).sort()).toEqual([false, true]);
      const receiptAudit = await db
        .select({ metadata: auditLogs.metadata })
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.entityId, parcel.id),
            eq(auditLogs.action, 'PARCEL_RETURN_RECEIVED_AT_SOURCE'),
          ),
        );
      expect(receiptAudit).toMatchObject([
        {
          metadata: {
            previousReturnChargePsw: initialChargePsw,
            additionalReturnChargePsw: addedChargePsw,
            returnFeePsw,
          },
        },
      ]);
      expect((await query('incoming')).data).toHaveLength(0);
      expect((await query('received')).data).toHaveLength(1);
      expect((await query(view)).data).toMatchObject([
        { id: parcel.id, principalPsw, returnFeePsw },
      ]);
      expect(
        (
          await listSenderReturns({
            ...actor,
            branchId: destinationId,
            view,
            page: 1,
            search: parcel.bookingCode,
          })
        ).data,
      ).toHaveLength(0);
      const wrongView = view === 'pickup' ? 'cashier' : 'pickup';
      expect((await query(wrongView)).data).toHaveLength(0);
      await expect(
        deliverReturnToSender(actor, { ...delivery, view: wrongView }),
      ).rejects.toMatchObject({ status: 409 });
      await expect(
        deliverReturnToSender(actor, { ...delivery, principalPsw: principalPsw + 1 }),
      ).rejects.toThrow('amount due changed');
      await expect(
        deliverReturnToSender(actor, { ...delivery, signatureImage: 'invalid' }),
      ).rejects.toMatchObject({ status: 400 });
      await expect(
        deliverReturnToSender(actor, { ...delivery, senderId: createId() }),
      ).rejects.toThrow('sender changed');
      if (view === 'cashier') {
        await expect(
          deliverReturnToSender({ ...actor, actorId: fixture.newPicker }, delivery),
        ).rejects.toThrow('active cashier session');
      }
      const getSales = (mode: 'receiver' | 'sender' | 'full') =>
        getCurrentActiveSessionSummarySvc({
          cashierId: actor.actorId,
          branchId: actor.branchId,
          mode,
        });
      const salesBefore = await getSales('receiver');
      const officeBefore = await getSales('sender');
      const results = await Promise.all([
        deliverReturnToSender(actor, delivery),
        deliverReturnToSender(actor, delivery),
      ]);
      expect(results.filter((item) => !item.alreadyDelivered)).toHaveLength(1);
      const salesAfter = await getSales('receiver');
      const fullCashier = await getSales('full');
      const collected = principalPsw + returnFeePsw;
      expect(salesAfter!.totalSalesPsw).toBe(salesBefore!.totalSalesPsw + collected);
      expect(salesAfter!.totalFullCashierExpectedPsw).toBe(
        salesBefore!.totalFullCashierExpectedPsw + collected,
      );
      expect(fullCashier!.totalSalesPsw).toBe(
        officeBefore!.totalSalesPsw + salesBefore!.totalSalesPsw + collected,
      );
      expect((await getSales('sender'))!.totalSalesPsw).toBe(officeBefore!.totalSalesPsw);
      const [saved] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
      expect(saved).toMatchObject({
        status: ParcelStatus.RETURNED_TO_SENDER,
        bookingCode: parcel.bookingCode,
        trackingCode: parcel.trackingCode,
        bookingId: parcel.bookingId,
        sourceId: fixture.branchId,
        destinationId,
      });
      expect(
        (
          await db
            .select({ id: bookings.id })
            .from(bookings)
            .where(eq(bookings.companyId, fixture.companyId))
        ).map(({ id }) => id),
      ).toEqual([parcel.bookingId]);
      const [evidence] = await db
        .select()
        .from(parcelReturnHandovers)
        .where(eq(parcelReturnHandovers.parcelId, parcel.id));
      expect(evidence).toMatchObject({
        deliveredBy: fixture.actor,
        senderId: parcel.senderId,
        signatureImage,
        cashierSessionId: collected ? sessionId : null,
      });
      const posted = await db
        .select()
        .from(payments)
        .where(
          and(eq(payments.parcelId, parcel.id), eq(payments.cashierType, CashierType.TOBEPAID)),
        );
      expect(posted).toHaveLength(Number(principalPsw > 0) + Number(returnFeePsw > 0));
      const principal = posted.find((item) => item.component === PaymentComponent.PRINCIPAL);
      const fee = posted.find((item) => item.component === PaymentComponent.OTHER);
      expect(principal?.grossAmountPsw ?? 0).toBe(principalPsw);
      expect(fee?.grossAmountPsw ?? 0).toBe(returnFeePsw);
      for (const item of posted)
        expect(item).toMatchObject({
          payer: Payer.SENDER,
          branchId: fixture.branchId,
          cashierUserId: fixture.actor,
        });
      expect(evidence?.principalPaymentId).toBe(principal?.id ?? null);
      expect(evidence?.returnPaymentId).toBe(fee?.id ?? null);
      const report = await getDailyCashierSalesReportSvc({
        companyId: actor.companyId,
        branchId: actor.branchId,
        date: new Date().toISOString().slice(0, 10),
        viewerUserId: actor.actorId,
        canSelectCashier: false,
        cashierType: CashierType.TOBEPAID,
      });
      const reported = report.transactions.filter((item) => item.parcelId === parcel.id);
      expect(reported.reduce((sum, item) => sum + item.grossAmountPsw, 0)).toBe(collected);
      for (const item of reported)
        expect(item).toMatchObject({ cashierId: actor.actorId, sessionId, whoPaid: 'Sender' });
      expect((await query(view)).data).toHaveLength(0);
      expect((await query('received')).data).toHaveLength(0);
      expect((await query('history')).data).toHaveLength(1);
      expect((await query('cashier-history')).data).toHaveLength(collected ? 1 : 0);
      if (collected) {
        await expect(getSenderReturnReceipt(actor, parcel.id)).resolves.toMatchObject({
          bookingCode: parcel.bookingCode,
          trackingCode: parcel.trackingCode,
          receiptReference: returned.returnTag,
          principalPsw,
          returnFeePsw,
        });
        await expect(
          getSenderReturnReceipt({ ...actor, branchId: destinationId }, parcel.id),
        ).rejects.toMatchObject({ status: 404 });
        await db
          .update(payments)
          .set({ voidedAt: new Date() })
          .where(eq(payments.id, posted[0]!.id));
        await expect(getSenderReturnReceipt(actor, parcel.id)).rejects.toMatchObject({
          status: 409,
        });
      } else {
        await expect(getSenderReturnReceipt(actor, parcel.id)).rejects.toMatchObject({
          status: 404,
        });
      }
      const audit = await db
        .select()
        .from(auditLogs)
        .where(and(eq(auditLogs.entityId, parcel.id), eq(auditLogs.action, 'PARCEL_UPDATED')));
      expect(audit).toHaveLength(1);
      expect(audit[0]?.metadata).toMatchObject({
        principalPsw,
        returnFeePsw,
        senderIdentityVerified: true,
      });
    },
  );
});
