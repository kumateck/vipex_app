import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  branches,
  customers,
  parcelReceiverOtps,
  parcels,
  payments,
  pickupQueues,
} from '@/db/schemas';
import { ParcelStatus, PaymentMethod } from '@/db/schemas/enums';
import { confirmOfficePickupSvc } from '@/server/features/shipments/parcel-services/confirm-office-pickup';
import {
  createPickupQueueSvc,
  listActivePickupQueuesForBranchSvc,
} from '@/server/features/pickup-queues/service';
import { listParcelsRepo } from '@/server/features/shipments/parcel-repositories/parcel-list.repository';
import { encodeHandoverSignature } from '@/shared/shipments/handover-signature';
import { OFFICE_PICKUP_STATUSES } from '@/shared/shipments/office-pickup';
import { getReceiverOtpSession } from '@/server/features/parcel-receiver-otp/session.service';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

const signatureImage = encodeHandoverSignature(
  [
    [
      { x: 12, y: 30 },
      { x: 140, y: 100 },
    ],
  ],
  300,
  240,
);
const receiverTelephone = '0240000000';

describe('signed office pickup', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  beforeAll(async () => {
    fixture = await createShelfPickupFixture({ usePickupQueue: true });
    await db
      .update(branches)
      .set({ requirePickupOtp: true })
      .where(eq(branches.id, fixture.branchId));
  });
  afterAll(async () => {
    if (!fixture) return;
    await db.delete(parcelReceiverOtps).where(eq(parcelReceiverOtps.companyId, fixture.companyId));
    await fixture.cleanup();
  });

  async function setup(day = 0, status = ParcelStatus.AWAITING_PICKUP) {
    const parcel = await fixture.parcel(undefined, { status });
    await db
      .update(customers)
      .set({ telephone: receiverTelephone })
      .where(eq(customers.id, parcel.receiverId));
    await db
      .update(parcels)
      .set({ chargePsw: 0, plannedToBePaidPsw: 0, receivedAt: new Date() })
      .where(eq(parcels.id, parcel.id));
    const ticket = await fixture.ticket(parcel.id, { day });
    const [otp] = await db
      .insert(parcelReceiverOtps)
      .values({
        companyId: fixture.companyId,
        branchId: fixture.branchId,
        parcelId: parcel.id,
        targetReceiver: 'main',
        phone: receiverTelephone,
        otpHash: 'fixture',
        createdBy: fixture.actor,
        expiresAt: new Date(Date.now() + 60_000),
        verifiedAt: new Date(),
        verificationToken: parcel.id,
        verificationTokenExpiresAt: new Date(Date.now() + 60_000),
      })
      .returning();
    return {
      parcel,
      ticket,
      otp: otp!,
      input: {
        parcelId: parcel.id,
        companyId: fixture.companyId,
        branchId: fixture.branchId,
        locationId: fixture.locationId,
        actorUserId: fixture.actor,
        confirmedBy: fixture.oldPicker,
        handoverTarget: 'main' as const,
        signatureImage,
        expectedMainReceiverId: parcel.receiverId,
        expectedSecondReceiverId: null,
        secondReceiverId: null,
        cardId: null,
        cardNumber: null,
        secondCardId: null,
        secondCardNumber: null,
        receiverOtpVerificationToken: parcel.id,
      },
    };
  }

  test('issues a current-day ticket and completes OTP pickup for an uncalled parcel', async () => {
    const {
      parcel,
      ticket: yesterday,
      input,
    } = await setup(1, ParcelStatus.ARRIVED_AT_DESTINATION);
    const createInput = { parcelId: parcel.id, queuedBy: fixture.actor, sendSms: false };
    const list = (queuedOnly?: true) =>
      listParcelsRepo({
        parcelId: parcel.id,
        statuses: OFFICE_PICKUP_STATUSES,
        pickupQueueTodayOnly: true,
        hasPickupQueue: queuedOnly,
        limit: 20,
        offset: 0,
      });
    expect((await list()).data[0]?.pickupQueueId).toBeNull();
    expect((await list(true)).totalRecords).toBe(0);
    expect(await getReceiverOtpSession({ ...input, targetReceiver: 'main' })).toMatchObject({
      verificationToken: parcel.id,
    });
    await expect(confirmOfficePickupSvc(input)).rejects.toThrow('Create a pickup queue ticket');
    const [today, retry] = await Promise.all([
      createPickupQueueSvc(createInput),
      createPickupQueueSvc(createInput),
    ]);
    expect(today.id).toBe(retry.id);
    expect(today.id).not.toBe(yesterday.id);
    expect((await list(true)).totalRecords).toBe(1);
    expect((await list()).data.map((row) => row.pickupQueueId)).toEqual([today.id]);
    expect(
      (await listActivePickupQueuesForBranchSvc(fixture.branchId)).map((row) => row.id),
    ).not.toContain(yesterday.id);
    await confirmOfficePickupSvc(input);
    const tickets = await db
      .select()
      .from(pickupQueues)
      .where(eq(pickupQueues.parcelId, parcel.id));
    expect(tickets).toHaveLength(2);
    expect(tickets.every((ticket) => ticket.endedAt !== null)).toBe(true);
  });

  test('routes credit to office pickup and completes it with no principal payment', async () => {
    const { parcel, input } = await setup();
    await db
      .update(parcels)
      .set({ method: PaymentMethod.CREDIT, chargePsw: 5000 })
      .where(eq(parcels.id, parcel.id));
    const list = (cashierCollectionRequired: boolean) =>
      listParcelsRepo({ parcelId: parcel.id, cashierCollectionRequired, limit: 20, offset: 0 });

    expect((await list(true)).totalRecords).toBe(0);
    expect((await list(false)).data).toMatchObject([{ id: parcel.id, outstandingPrincipalPsw: 0 }]);
    await confirmOfficePickupSvc(input);
    expect((await db.select().from(parcels).where(eq(parcels.id, parcel.id)))[0]).toMatchObject({
      status: ParcelStatus.DELIVERED_BY_OFFICE,
    });
    expect(await db.select().from(payments).where(eq(payments.parcelId, parcel.id))).toHaveLength(
      0,
    );
  });

  test('rejects missing signatures and out-of-branch requests without consuming OTP or ending the queue', async () => {
    const { parcel, ticket, otp, input } = await setup();
    await expect(confirmOfficePickupSvc({ ...input, signatureImage: '' })).rejects.toThrow(
      'signature',
    );
    await expect(confirmOfficePickupSvc({ ...input, branchId: fixture.companyId })).rejects.toThrow(
      'not found',
    );
    await expect(
      confirmOfficePickupSvc({ ...input, receiverOtpVerificationToken: 'invalid' }),
    ).rejects.toThrow('verification');
    await db
      .update(parcelReceiverOtps)
      .set({ phone: '0240000001' })
      .where(eq(parcelReceiverOtps.id, otp.id));
    await expect(confirmOfficePickupSvc(input)).rejects.toMatchObject({ status: 401 });
    const [saved] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
    const [queue] = await db.select().from(pickupQueues).where(eq(pickupQueues.id, ticket.id));
    const [verified] = await db
      .select()
      .from(parcelReceiverOtps)
      .where(eq(parcelReceiverOtps.id, otp.id));
    expect(saved?.status).toBe(ParcelStatus.AWAITING_PICKUP);
    expect(saved?.deliveryConfirmationSnapshot).toBeNull();
    expect(queue?.endedAt).toBeNull();
    expect(verified?.verificationToken).toBe(parcel.id);
  });

  test('records the second collector and only completes a duplicate submission once', async () => {
    const { parcel, ticket, otp, input } = await setup();
    const [collector] = await db
      .insert(customers)
      .values({
        companyId: fixture.companyId,
        fullname: 'Second collector',
        createdBy: fixture.actor,
      })
      .returning();
    const signed = { ...input, handoverTarget: 'second' as const, secondReceiverId: collector!.id };
    const outcomes = await Promise.allSettled([
      confirmOfficePickupSvc(signed),
      confirmOfficePickupSvc(signed),
    ]);
    expect(outcomes.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    const [saved] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
    const [queue] = await db.select().from(pickupQueues).where(eq(pickupQueues.id, ticket.id));
    const [verified] = await db
      .select()
      .from(parcelReceiverOtps)
      .where(eq(parcelReceiverOtps.id, otp.id));
    expect(saved?.status).toBe(ParcelStatus.DELIVERED_BY_OFFICE);
    expect(saved?.secondReceiverId).toBe(collector!.id);
    expect(saved?.deliveryConfirmationSnapshot).toMatchObject({
      paymentIds: [],
      pickupQueueId: ticket.id,
      officePickupSignature: {
        handoverTarget: 'second',
        customerId: collector!.id,
        signatureImage,
        capturedBy: fixture.actor,
      },
    });
    expect(queue?.endedAt).toBeInstanceOf(Date);
    expect(verified?.verificationToken).toBeNull();
  });

  test('requires a fresh signature after the linked second receiver is removed', async () => {
    const { parcel, input } = await setup();
    const [collector] = await db
      .insert(customers)
      .values({
        companyId: fixture.companyId,
        fullname: 'Previous collector',
        createdBy: fixture.actor,
      })
      .returning();
    await expect(
      confirmOfficePickupSvc({
        ...input,
        handoverTarget: 'second',
        expectedSecondReceiverId: collector!.id,
        secondReceiverId: collector!.id,
      }),
    ).rejects.toThrow('Receiver changed');
    const [saved] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
    expect(saved?.deliveryConfirmationSnapshot).toBeNull();
    expect(saved?.secondReceiverId).toBeNull();
  });
});
