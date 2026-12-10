import { describe, expect, test } from 'bun:test';
import { getConsignmentPaymentStatus } from './payment-status';

describe('getConsignmentPaymentStatus', () => {
  test('marks a sender-paid parcel as paid', () => {
    expect(getConsignmentPaymentStatus({ chargePsw: 5_000, plannedToBePaidPsw: 0 })).toEqual({
      dotClassName: 'bg-status-success-solid',
    });
  });

  test('marks a receiver-paid parcel as to be paid', () => {
    expect(getConsignmentPaymentStatus({ chargePsw: 5_000, plannedToBePaidPsw: 5_000 })).toEqual({
      dotClassName: 'bg-status-warning-solid',
    });
  });

  test('marks a split-payment parcel as partial', () => {
    expect(getConsignmentPaymentStatus({ chargePsw: 5_000, plannedToBePaidPsw: 2_000 })).toEqual({
      dotClassName: 'bg-status-info-solid',
    });
  });
});
