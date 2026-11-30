import { getDeliveryChangeContextByParcelRepo } from '@/server/features/deliveries/delivery-change-request.repository';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createRiderReturnFeeFixture } from '../utils/rider-return-fee-fixture';
import { getDeliveryByParcelRepo } from '@/server/features/deliveries/repository';
import {
  decideDeliveryChangeSvc,
  requestDeliveryChangeSvc,
} from '@/server/features/deliveries/delivery-change-request.service';

describe('rider address changes', () => {
  let fixture: Awaited<ReturnType<typeof createRiderReturnFeeFixture>>;
  beforeAll(async () => {
    fixture = await createRiderReturnFeeFixture();
  });
  afterAll(async () => {
    await fixture?.cleanup();
  });

  test('adds a surcharge to the existing fee and applies the new address on approval', async () => {
    const id = await fixture.parcel(2500);
    const request = {
      parcelId: id,
      riderUserId: fixture.oldPicker,
      requestedDropoffAddress: 'New address',
      reason: 'Customer moved',
    };
    await expect(
      requestDeliveryChangeSvc({ ...request, additionalDeliveryFeeCedis: -1 }),
    ).rejects.toThrow('additional');
    const pending = await requestDeliveryChangeSvc({
      ...request,
      additionalDeliveryFeeCedis: '5.25',
    });
    expect(await getDeliveryChangeContextByParcelRepo(id)).toMatchObject({
      currentChargePsw: 2500,
      requestedChargePsw: 3025,
      status: 'PENDING',
    });
    await decideDeliveryChangeSvc({
      deliveryId: pending.id,
      branchId: fixture.branchId,
      reviewerUserId: fixture.actor,
      decision: 'APPROVED',
    });
    expect(await getDeliveryByParcelRepo(id)).toMatchObject({
      chargePsw: 3025,
      dropoffAddress: 'New address',
    });
    expect(await getDeliveryChangeContextByParcelRepo(id)).toMatchObject({ status: 'APPROVED' });
  });
});
