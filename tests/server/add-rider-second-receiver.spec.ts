import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  auditLogs,
  customers,
  deliveries,
  parcelReceiverOtps,
  parcels,
  rolePermissions,
} from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { addRiderSecondReceiverSvc } from '@/server/features/deliveries/add-rider-second-receiver.service';
import * as smsEvents from '@/server/features/notification-hub/services/sms-events.service';
import { PermissionKeys } from '@/shared/permissions/constants';
import { createTestAccessToken } from '../utils/auth-session';
import { http } from '../utils/request';
import { createRiderReturnFeeFixture } from '../utils/rider-return-fee-fixture';

describe('assigned rider adds a second receiver', () => {
  let fixture: Awaited<ReturnType<typeof createRiderReturnFeeFixture>>;

  beforeAll(async () => {
    fixture = await createRiderReturnFeeFixture();
  });

  afterAll(async () => {
    await fixture?.cleanup();
  });

  function add(parcelId: string, telephone: string) {
    return addRiderSecondReceiverSvc({
      parcelId,
      telephone,
      fullname: 'Rider-added receiver',
      companyId: fixture.companyId,
      riderUserId: fixture.oldPicker,
    });
  }

  function token(userId: string) {
    return createTestAccessToken({ userId, email: `${userId}@example.test`, permissions: [] });
  }

  function request(method: 'PUT' | 'POST', path: string, body: object, accessToken?: string) {
    return http(method, `/v1/deliveries/dd/${path}`, {
      headers: {
        'content-type': 'application/json',
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
  }

  test('authorizes only the assigned rider and uses the newly saved receiver for OTP and handover', async () => {
    const parcelId = await fixture.parcel();
    await db
      .update(parcels)
      .set({
        secondReceiverNameSnapshot: 'Old contact',
      })
      .where(eq(parcels.id, parcelId));
    const path = `${parcelId}/second-receiver`;
    const body = { fullname: '  New receiver  ', telephone: '0553334444' };
    const future = new Date(Date.now() + 60_000);
    const [previousOtp] = await db
      .insert(parcelReceiverOtps)
      .values({
        parcelId,
        companyId: fixture.companyId,
        branchId: fixture.branchId,
        targetReceiver: 'second',
        deliveryRiderId: fixture.oldPicker,
        phone: body.telephone,
        otpHash: 'old-otp',
        expiresAt: future,
        verifiedAt: new Date(),
        verificationToken: 'old-token',
        verificationTokenExpiresAt: future,
        createdBy: fixture.oldPicker,
      })
      .returning({ id: parcelReceiverOtps.id });
    const [assigned, other] = await Promise.all([
      token(fixture.oldPicker),
      token(fixture.newPicker),
    ]);
    expect((await request('PUT', path, body)).status).toBe(401);
    expect((await request('PUT', path, body, assigned)).status).toBe(403);
    await db.insert(rolePermissions).values({
      companyId: fixture.companyId,
      roleId: fixture.roleId,
      permission: PermissionKeys.CanCompleteDoorstepDelivery,
    });
    expect((await request('PUT', path, body, other)).status).toBe(404);
    expect((await request('PUT', path, { ...body, telephone: '123' }, assigned)).status).toBe(400);

    const saved = await request('PUT', path, body, assigned);
    expect(saved.status).toBe(200);
    const receiver = await saved.json();
    expect(receiver).toMatchObject({
      secondReceiverName: 'New receiver',
      secondReceiverPhone: body.telephone,
    });
    const [pending] = await db.select().from(parcels).where(eq(parcels.id, parcelId));
    expect(pending).toMatchObject({
      status: ParcelStatus.DISPATCHED,
      secondReceiverId: receiver.secondReceiverId,
      secondReceiverNameSnapshot: 'New receiver',
      confirmedAt: null,
    });
    const [expired] = await db
      .select()
      .from(parcelReceiverOtps)
      .where(eq(parcelReceiverOtps.id, previousOtp!.id));
    expect(expired?.verificationToken).toBeNull();
    expect(expired?.expiresAt.getTime()).toBeLessThan(future.getTime());

    const sms = spyOn(smsEvents, 'dispatchSmsEventSvc').mockResolvedValue({ status: 'sent' });
    try {
      const target = { targetReceiver: 'second' };
      expect((await request('POST', `${parcelId}/otp/request`, target, assigned)).status).toBe(200);
      expect(sms.mock.calls[0]?.[0]).toMatchObject({
        phone: body.telephone,
        recipientType: 'second_receiver',
      });
      const otp = String(sms.mock.calls[0]?.[0].variables.otp);
      const verified = await request(
        'POST',
        `${parcelId}/otp/verify`,
        { ...target, otp },
        assigned,
      );
      expect(verified.status).toBe(200);
      const { verificationToken } = await verified.json();
      const signed = await request(
        'POST',
        `${parcelId}/rider-given`,
        {
          handoverTarget: 'second',
          secondReceiverId: receiver.secondReceiverId,
          riderUserId: fixture.oldPicker,
          receiverOtpVerificationToken: verificationToken,
          signatureImage: 'data:image/png;base64,second-signature',
        },
        assigned,
      );
      expect(signed.status).toBe(200);
      const [delivery] = await db
        .select()
        .from(deliveries)
        .where(eq(deliveries.parcelId, parcelId));
      expect(delivery?.signatureImage).toBe('data:image/png;base64,second-signature');
    } finally {
      sms.mockRestore();
    }
  });

  test('keeps an existing assignment and makes a same-number retry idempotent', async () => {
    const parcelId = await fixture.parcel();
    const telephone = '0553335555';
    const otherTelephone = '0553336666';
    const calls = await Promise.allSettled([
      add(parcelId, telephone),
      add(parcelId, otherTelephone),
    ]);
    const winner = calls.find((result) => result.status === 'fulfilled');
    expect(winner?.status).toBe('fulfilled');
    if (!winner || winner.status !== 'fulfilled') throw new Error('Expected one saved receiver');
    const rejected = calls.find((result) => result.status === 'rejected');
    expect(rejected?.reason?.message).toContain('already assigned');
    expect(await add(parcelId, winner.value.secondReceiverPhone)).toEqual(winner.value);
    const savedCustomers = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.companyId, fixture.companyId),
          inArray(customers.telephone, [telephone, otherTelephone]),
        ),
      );
    expect(savedCustomers.map((customer) => customer.id)).toEqual([winner.value.secondReceiverId]);
    const audit = await db
      .select()
      .from(auditLogs)
      .where(
        and(eq(auditLogs.entityId, parcelId), eq(auditLogs.action, 'PARCEL_SECOND_RECEIVER_SET')),
      );
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      actorUserId: fixture.oldPicker,
      metadata: { source: 'rider-handover' },
    });
  });

  test('reuses the existing primary number and rejects the main receiver or pending delivery changes', async () => {
    const parcelId = await fixture.parcel();
    const [existing] = await db
      .insert(customers)
      .values({
        id: createId(),
        companyId: fixture.companyId,
        fullname: 'Existing contact',
        telephone: '0557776666',
        telephone2: '0557775555',
        createdBy: fixture.actor,
      })
      .returning();
    const [parcel] = await db
      .select({ receiverId: parcels.receiverId })
      .from(parcels)
      .where(eq(parcels.id, parcelId));
    await db
      .update(customers)
      .set({ telephone: '0245550100', telephone2: '0245550101' })
      .where(eq(customers.id, parcel!.receiverId));
    await expect(add(parcelId, '0245550101')).rejects.toThrow('main receiver');
    await expect(add(parcelId, existing!.telephone2!)).rejects.toThrow('primary telephone');
    await db
      .update(deliveries)
      .set({ changeRequestStatus: 'PENDING' })
      .where(eq(deliveries.parcelId, parcelId));
    await expect(add(parcelId, existing!.telephone!)).rejects.toThrow(
      'pending address or fee change',
    );
    await db
      .update(deliveries)
      .set({ changeRequestStatus: null })
      .where(eq(deliveries.parcelId, parcelId));
    expect(await add(parcelId, existing!.telephone!)).toEqual({
      secondReceiverId: existing!.id,
      secondReceiverName: existing!.fullname,
      secondReceiverPhone: '0557776666',
    });
  });
});
