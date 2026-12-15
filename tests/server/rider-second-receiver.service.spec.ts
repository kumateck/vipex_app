import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, customers } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { doorToDoorRiderGivenToCustomerSvc } from '@/server/features/deliveries/rider-handover.service';
import { getParcelRepo } from '@/server/features/shipments/parcels.repository';
import { getDeliveryByParcelRepo } from '@/server/features/deliveries/repository';
import { listDoorstepByRiderSvc } from '@/server/features/deliveries/service';
import * as smsEvents from '@/server/features/notification-hub/services/sms-events.service';
import { getRiderReceiverOtpSession } from '@/server/features/parcel-receiver-otp/rider-session';
import {
  requestReceiverOtpSvc,
  verifyReceiverOtpSvc,
} from '@/server/features/parcel-receiver-otp/service';
import {
  setParcelSecondReceiverSvc,
  removeParcelSecondReceiverSvc,
} from '@/server/features/shipments/parcel-second-receiver.service';
import { createRiderReturnFeeFixture } from '../utils/rider-return-fee-fixture';

describe('rider handover second receiver', () => {
  let fixture: Awaited<ReturnType<typeof createRiderReturnFeeFixture>>;
  beforeAll(async () => {
    fixture = await createRiderReturnFeeFixture();
  });
  afterAll(async () => {
    await fixture?.cleanup();
  });
  const customer = async (name: string, deleted = false) => {
    const [row] = await db
      .insert(customers)
      .values({
        companyId: fixture.companyId,
        fullname: name,
        telephone: `05${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
        createdBy: fixture.actor,
        isDeleted: deleted,
      })
      .returning();
    return row!;
  };
  const handover = (parcelId: string, secondReceiverId: string, riderUserId = fixture.oldPicker) =>
    doorToDoorRiderGivenToCustomerSvc({
      parcelId,
      riderUserId,
      secondReceiverId,
      receiverOtpVerificationToken: 'invalid',
      signatureImage: 'data:image/png;base64,signed',
      deliveryFeeAmountCedis: 0,
    });

  const cashierSets = (parcelId: string, telephone = '0551112222') =>
    setParcelSecondReceiverSvc({
      parcelId,
      companyId: fixture.companyId,
      branchId: fixture.branchId,
      actorUserId: fixture.actor,
      fullname: 'Cashier-authorized receiver',
      telephone,
    });
  test('cashier adds a receiver while dispatched and rider selects it without creating a customer', async () => {
    const parcelId = await fixture.parcel();
    const saved = await cashierSets(parcelId);
    const before = await getParcelRepo(parcelId);
    const list = await listDoorstepByRiderSvc({ riderUserId: fixture.oldPicker });
    expect(list.rows.find((row) => row.parcelId === parcelId)).toMatchObject({
      secondReceiverId: saved.secondReceiverId,
      secondReceiverName: 'Cashier-authorized receiver',
      secondReceiverPhone: '0551112222',
    });
    await doorToDoorRiderGivenToCustomerSvc({
      parcelId,
      riderUserId: fixture.oldPicker,
      handoverTarget: 'second',
      receiverOtpVerificationToken: await fixture.verifyRiderOtp(
        parcelId,
        fixture.oldPicker,
        'second',
      ),
      secondReceiverId: saved.secondReceiverId,
      signatureImage: 'data:image/png;base64,signed',
    });
    expect(await getParcelRepo(parcelId)).toMatchObject({
      status: ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
      secondReceiverId: saved.secondReceiverId,
      secondReceiverNameSnapshot: before?.secondReceiverNameSnapshot,
    });
    expect((await getDeliveryByParcelRepo(parcelId))?.signatureImage).toBe(
      'data:image/png;base64,signed',
    );
    const audit = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, parcelId),
          eq(auditLogs.action, 'RIDER_HANDOVER_RECEIVER_SELECTED'),
        ),
      );
    expect(audit).toHaveLength(1);
    expect(audit[0]?.metadata).toMatchObject({
      handoverTarget: 'second',
      receiverId: saved.secondReceiverId,
    });
    await expect(cashierSets(parcelId)).rejects.toThrow('can no longer change');
  });
  test('switches to the second receiver immediately after sending the main receiver OTP', async () => {
    const parcelId = await fixture.parcel();
    const parcel = await getParcelRepo(parcelId);
    await db
      .update(customers)
      .set({ telephone: '0245550100' })
      .where(eq(customers.id, parcel!.receiverId));
    const { secondReceiverId } = await cashierSets(parcelId);
    const sendSms = spyOn(smsEvents, 'dispatchSmsEventSvc').mockResolvedValue({ status: 'sent' });
    const scope = {
      companyId: fixture.companyId,
      branchId: fixture.branchId,
      parcelId,
      deliveryRiderId: fixture.oldPicker,
      requestedBy: fixture.oldPicker,
    };
    const main = { ...scope, targetReceiver: 'main' as const };
    const second = { ...scope, targetReceiver: 'second' as const };
    const handover = {
      parcelId,
      riderUserId: fixture.oldPicker,
      handoverTarget: 'second' as const,
      secondReceiverId,
      signatureImage: 'data:image/png;base64,second-signature',
    };

    try {
      await requestReceiverOtpSvc(main);
      await requestReceiverOtpSvc(second);
      expect(sendSms).toHaveBeenCalledTimes(2);
      expect(sendSms.mock.calls[1]?.[0]).toMatchObject({
        phone: '0551112222',
        recipientType: 'second_receiver',
      });
      await expect(requestReceiverOtpSvc(second)).rejects.toThrow('Wait 60 seconds');
      await expect(requestReceiverOtpSvc(main)).rejects.toThrow('Wait 60 seconds');

      const verify = (request: typeof main | typeof second, call: number) =>
        verifyReceiverOtpSvc({
          ...request,
          otp: String(sendSms.mock.calls[call]?.[0].variables.otp),
        });
      const mainOtp = await verify(main, 0);
      const secondOtp = await verify(second, 1);
      await expect(
        doorToDoorRiderGivenToCustomerSvc({
          ...handover,
          receiverOtpVerificationToken: mainOtp.verificationToken,
        }),
      ).rejects.toThrow('OTP verification required');
      await doorToDoorRiderGivenToCustomerSvc({
        ...handover,
        receiverOtpVerificationToken: secondOtp.verificationToken,
      });
      expect((await getParcelRepo(parcelId))?.status).toBe(
        ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
      );
      expect(await getRiderReceiverOtpSession(main)).toBeNull();
      expect(await getRiderReceiverOtpSession(second)).toBeNull();
      await expect(requestReceiverOtpSvc(second)).rejects.toThrow('Delivery must be dispatched');
      expect(sendSms).toHaveBeenCalledTimes(2);
    } finally {
      sendSms.mockRestore();
    }
  });
  test('rejects stale or unlinked mobile choices and preserves the signature state', async () => {
    const parcelId = await fixture.parcel();
    const first = await cashierSets(parcelId);
    const second = await cashierSets(parcelId, '0553334444');
    await expect(
      doorToDoorRiderGivenToCustomerSvc({
        parcelId,
        riderUserId: fixture.oldPicker,
        handoverTarget: 'second',
        receiverOtpVerificationToken: 'invalid',
        secondReceiverId: first.secondReceiverId,
        signatureImage: 'data:image/png;base64,signed',
      }),
    ).rejects.toThrow('refresh');
    await removeParcelSecondReceiverSvc({
      parcelId,
      companyId: fixture.companyId,
      branchId: fixture.branchId,
      actorUserId: fixture.actor,
    });
    await expect(
      doorToDoorRiderGivenToCustomerSvc({
        parcelId,
        riderUserId: fixture.oldPicker,
        handoverTarget: 'second',
        receiverOtpVerificationToken: 'invalid',
        secondReceiverId: second.secondReceiverId,
        signatureImage: 'data:image/png;base64,signed',
      }),
    ).rejects.toThrow('refresh');
    expect((await getParcelRepo(parcelId))?.status).toBe(ParcelStatus.DISPATCHED);
    expect((await getDeliveryByParcelRepo(parcelId))?.signatureImage).toBeNull();
  });
  test('main receiver selection keeps the cashier-added contact and records who received the parcel', async () => {
    const parcelId = await fixture.parcel();
    const saved = await cashierSets(parcelId);
    await doorToDoorRiderGivenToCustomerSvc({
      parcelId,
      riderUserId: fixture.oldPicker,
      handoverTarget: 'main',
      receiverOtpVerificationToken: await fixture.verifyRiderOtp(parcelId, fixture.oldPicker),
      signatureImage: 'data:image/png;base64,main-signature',
    });
    expect((await getParcelRepo(parcelId))?.secondReceiverId).toBe(saved.secondReceiverId);
    const audit = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, parcelId),
          eq(auditLogs.action, 'RIDER_HANDOVER_RECEIVER_SELECTED'),
        ),
      );
    expect(audit[0]?.metadata).toMatchObject({ handoverTarget: 'main' });
  });
  test('rejects an OTP token issued for a different rider before saving the signature', async () => {
    const parcelId = await fixture.parcel();
    const token = await fixture.verifyRiderOtp(parcelId, fixture.newPicker);
    await expect(
      doorToDoorRiderGivenToCustomerSvc({
        parcelId,
        riderUserId: fixture.oldPicker,
        receiverOtpVerificationToken: token,
        handoverTarget: 'main',
        signatureImage: 'data:image/png;base64,signed',
      }),
    ).rejects.toThrow('OTP verification required');
    expect((await getDeliveryByParcelRepo(parcelId))?.signatureImage).toBeNull();
  });
  test('rejects the main receiver and inactive customers without completing delivery', async () => {
    const parcelId = await fixture.parcel();
    const parcel = await getParcelRepo(parcelId);
    const deleted = await customer('Deleted Receiver', true);
    for (const id of [parcel!.receiverId, deleted.id, 'missing-receiver']) {
      await expect(handover(parcelId, id)).rejects.toThrow();
      expect(await getParcelRepo(parcelId)).toMatchObject({
        status: ParcelStatus.DISPATCHED,
        secondReceiverId: null,
      });
      expect((await getDeliveryByParcelRepo(parcelId))?.signatureImage).toBeNull();
    }
  });
  test('keeps assignment validation ahead of all receiver mutations', async () => {
    const parcelId = await fixture.parcel();
    const receiver = await customer('Not handed over');
    await expect(handover(parcelId, receiver.id, fixture.newPicker)).rejects.toThrow(
      'not assigned',
    );
    expect(await getParcelRepo(parcelId)).toMatchObject({
      status: ParcelStatus.DISPATCHED,
      secondReceiverId: null,
    });
  });
});
