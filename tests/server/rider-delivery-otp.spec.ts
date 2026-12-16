import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { customers, parcelReceiverOtps, parcels } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { doorToDoorRiderGivenToCustomerSvc } from '@/server/features/deliveries/rider-handover.service';
import {
  expireFailedParcelReceiverOtpRepo,
  renewRiderOtpRepo,
} from '@/server/features/parcel-receiver-otp/repository';
import { getRiderReceiverOtpSession } from '@/server/features/parcel-receiver-otp/rider-session';
import {
  assertReceiverOtpVerifiedSvc,
  verifyReceiverOtpSvc,
} from '@/server/features/parcel-receiver-otp/service';
import { hashOtp } from '@/server/utils/otp';
import { createRiderReturnFeeFixture } from '../utils/rider-return-fee-fixture';

describe('rider delivery OTP recovery', () => {
  let fixture: Awaited<ReturnType<typeof createRiderReturnFeeFixture>>;
  beforeAll(async () => {
    fixture = await createRiderReturnFeeFixture();
  });
  afterAll(async () => {
    await fixture?.cleanup();
  });

  test('handles retry, expiry and single-use handover without ending the rider session', async () => {
    const parcelId = await fixture.parcel();
    const [parcel] = await db
      .select({ receiverId: parcels.receiverId })
      .from(parcels)
      .where(eq(parcels.id, parcelId));
    const [receiver] = await db
      .select({ phone: customers.telephone })
      .from(customers)
      .where(eq(customers.id, parcel!.receiverId));
    const phone = receiver?.phone ?? '0245550100';
    await db
      .update(customers)
      .set({ telephone: phone })
      .where(eq(customers.id, parcel!.receiverId));
    const scope = {
      companyId: fixture.companyId,
      parcelId,
      targetReceiver: 'main' as const,
      deliveryRiderId: fixture.oldPicker,
    };
    const otp = '123456';
    const issue = (code = otp, expiresAt = new Date(Date.now() + 600_000)) =>
      hashOtp(parcelId, code).then((otpHash) =>
        renewRiderOtpRepo({
          ...scope,
          phone,
          otpHash,
          expiresAt,
          branchId: fixture.branchId,
          createdBy: fixture.oldPicker,
        }),
      );
    const unsent = await issue();
    await expect(issue()).rejects.toThrow('Wait 60 seconds');
    await expireFailedParcelReceiverOtpRepo(unsent!.id);
    expect(await getRiderReceiverOtpSession(scope)).toBeNull();

    const issued = await issue();
    const sent = await getRiderReceiverOtpSession(scope);
    expect(sent?.expiresAt).toBe(issued!.expiresAt.toISOString());
    expect(await getRiderReceiverOtpSession({ ...scope, targetReceiver: 'second' })).toBeNull();
    expect(
      await getRiderReceiverOtpSession({ ...scope, deliveryRiderId: fixture.newPicker }),
    ).toBeNull();
    await expect(verifyReceiverOtpSvc({ ...scope, otp: '654321' })).rejects.toMatchObject({
      status: 400,
    });
    const [first, retry] = await Promise.all([
      verifyReceiverOtpSvc({ ...scope, otp }),
      verifyReceiverOtpSvc({ ...scope, otp }),
    ]);
    expect(retry.verificationToken).toBe(first.verificationToken);
    expect(retry.expiresAt).toBe(first.expiresAt);
    const validity = Date.parse(first.expiresAt) - Date.parse(first.serverNow);
    expect(validity).toBeGreaterThan(10_799_000);
    expect(validity).toBeLessThanOrEqual(10_800_000);

    await db
      .update(parcelReceiverOtps)
      .set({ expiresAt: new Date(Date.now() - 1_000) })
      .where(eq(parcelReceiverOtps.id, issued!.id));
    expect(await getRiderReceiverOtpSession(scope)).toMatchObject({
      verificationToken: first.verificationToken,
    });
    await expect(
      assertReceiverOtpVerifiedSvc({
        ...scope,
        verificationToken: first.verificationToken,
      }),
    ).resolves.toMatchObject({ id: issued!.id });
    await expect(verifyReceiverOtpSvc({ ...scope, otp })).rejects.toMatchObject({ status: 409 });

    const handover = (verificationToken: string) =>
      doorToDoorRiderGivenToCustomerSvc({
        parcelId,
        riderUserId: fixture.oldPicker,
        handoverTarget: 'main',
        receiverOtpVerificationToken: verificationToken,
        signatureImage: 'data:image/png;base64,signed',
      });
    await db
      .update(parcelReceiverOtps)
      .set({ verificationTokenExpiresAt: new Date(Date.now() - 1_000) })
      .where(eq(parcelReceiverOtps.id, issued!.id));
    expect(await getRiderReceiverOtpSession(scope)).toBeNull();
    await expect(handover(first.verificationToken)).rejects.toMatchObject({ status: 409 });
    const [pending] = await db
      .select({ status: parcels.status })
      .from(parcels)
      .where(eq(parcels.id, parcelId));
    expect(pending?.status).toBe(ParcelStatus.DISPATCHED);

    const newCode = '923714';
    await issue(newCode);
    await expect(verifyReceiverOtpSvc({ ...scope, otp })).rejects.toMatchObject({ status: 400 });
    const next = await verifyReceiverOtpSvc({ ...scope, otp: newCode });
    expect(next.verificationToken).not.toBe(first.verificationToken);
    await handover(next.verificationToken);
    expect(await getRiderReceiverOtpSession(scope)).toBeNull();
    await expect(
      assertReceiverOtpVerifiedSvc({ ...scope, verificationToken: next.verificationToken }),
    ).rejects.toMatchObject({ status: 409 });
    const [saved] = await db
      .select({ attempts: parcelReceiverOtps.attempts })
      .from(parcelReceiverOtps)
      .where(and(eq(parcelReceiverOtps.id, issued!.id), eq(parcelReceiverOtps.parcelId, parcelId)));
    expect(saved?.attempts).toBe(1);
  });
});
