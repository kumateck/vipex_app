import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { doorToDoorRiderGivenToCustomerSvc } from '@/server/features/deliveries/rider-handover.service';
import { listDoorstepByRiderSvc } from '@/server/features/deliveries/service';
import { getParcelRepo } from '@/server/features/shipments/parcels.repository';
import { getDeliveryByParcelRepo } from '@/server/features/deliveries/repository';
import { createRiderReturnFeeFixture } from '../utils/rider-return-fee-fixture';

describe('rider handover follows the destination branch pickup OTP setting', () => {
  let fixture: Awaited<ReturnType<typeof createRiderReturnFeeFixture>>;
  const setPickupOtp = (requirePickupOtp: boolean) =>
    db.update(branches).set({ requirePickupOtp }).where(eq(branches.id, fixture.branchId));

  beforeAll(async () => {
    fixture = await createRiderReturnFeeFixture();
  });
  afterAll(async () => {
    await setPickupOtp(true);
    await fixture?.cleanup();
  });

  test('OTP enabled: a handover without a verified OTP is rejected and nothing changes', async () => {
    await setPickupOtp(true);
    const parcelId = await fixture.parcel();
    const list = await listDoorstepByRiderSvc({ riderUserId: fixture.oldPicker });
    expect(list.rows.find((row) => row.parcelId === parcelId)?.requirePickupOtp).toBe(true);
    await expect(
      doorToDoorRiderGivenToCustomerSvc({
        parcelId,
        riderUserId: fixture.oldPicker,
        signatureImage: 'data:image/png;base64,signed',
      }),
    ).rejects.toThrow('Verify the receiver OTP');
    expect((await getParcelRepo(parcelId))?.status).toBe(ParcelStatus.DISPATCHED);
  });

  test('OTP disabled: the rider confirms with a signature only', async () => {
    await setPickupOtp(false);
    const parcelId = await fixture.parcel();
    const list = await listDoorstepByRiderSvc({ riderUserId: fixture.oldPicker });
    expect(list.rows.find((row) => row.parcelId === parcelId)?.requirePickupOtp).toBe(false);
    await doorToDoorRiderGivenToCustomerSvc({
      parcelId,
      riderUserId: fixture.oldPicker,
      signatureImage: 'data:image/png;base64,signed',
    });
    expect((await getParcelRepo(parcelId))?.status).toBe(
      ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
    );
    expect((await getDeliveryByParcelRepo(parcelId))?.signatureImage).toBe(
      'data:image/png;base64,signed',
    );
  });

  test('OTP disabled: the signature is still required', async () => {
    await setPickupOtp(false);
    const parcelId = await fixture.parcel();
    await expect(
      doorToDoorRiderGivenToCustomerSvc({
        parcelId,
        riderUserId: fixture.oldPicker,
        signatureImage: '   ',
      }),
    ).rejects.toThrow('Signature is required');
  });
});
