import { describe, expect, test } from 'bun:test';
import { ParcelStatus } from '@/db/schemas';
import { assertShelfPickerHomeDeliveryCandidate } from './shelf-picker-home-delivery.service';

describe('shelf picker home delivery eligibility', () => {
  test.each([
    ParcelStatus.ARRIVED_AT_DESTINATION,
    ParcelStatus.CUSTOMER_CONTACTED,
    ParcelStatus.AWAITING_PICKUP,
  ])('accepts an office pickup parcel with status %s', (status) => {
    expect(() => assertShelfPickerHomeDeliveryCandidate({ status })).not.toThrow();
  });

  test('rejects missing and stale parcels', () => {
    expect(() => assertShelfPickerHomeDeliveryCandidate(null)).toThrow('not found');
    expect(() =>
      assertShelfPickerHomeDeliveryCandidate({ status: ParcelStatus.HOME_DELIVERY_REQUESTED }),
    ).toThrow('eligible for office pickup');
  });
});
