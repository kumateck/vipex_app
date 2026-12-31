import { describe, expect, it } from 'bun:test';
import {
  findParcelAmountError,
  plannedToBePaidCedis,
  readParcelAmounts,
} from './parcel-create-amounts';
import { createEmptyParcel, createInitialFormValues } from './parcel-create-form.utils';
import type { ParcelBookingFormValues, ParcelFormValues } from './parcel-form.types';
import { hasTypedParcelField } from './use-parcel-draft';

function booking(...parcels: Partial<ParcelFormValues>[]): ParcelBookingFormValues {
  return {
    ...createInitialFormValues(),
    parcels: parcels.map((parcel) => ({ ...createEmptyParcel(), ...parcel })),
  };
}

describe('plannedToBePaidCedis (unchanged booking rule)', () => {
  it('receiver owes all, split owes the rest, sender owes nothing', () => {
    expect(plannedToBePaidCedis('RECEIVER', 25, 0)).toBe(25);
    expect(plannedToBePaidCedis('SPLIT', 25, 10)).toBe(15);
    expect(plannedToBePaidCedis('SPLIT', 25, 40)).toBe(0);
    expect(plannedToBePaidCedis('SENDER', 25, 0)).toBe(0);
  });
});

describe('readParcelAmounts', () => {
  it('parses charge, value and part-payment per parcel, blanks as 0', () => {
    const values = booking({ charge: '1,250.50', parcelValue: '', senderPartialPayment: '20' });
    expect(readParcelAmounts(values)).toEqual([{ charge: 1250.5, value: 0, partial: 20 }]);
  });
});

describe('findParcelAmountError (same messages as before)', () => {
  const check = (values: ParcelBookingFormValues) =>
    findParcelAmountError(values, readParcelAmounts(values));

  it('accepts valid sender, receiver and split parcels', () => {
    expect(
      check(
        booking(
          { charge: '30', paymentResponsibility: 'SENDER' },
          { charge: '25', paymentResponsibility: 'RECEIVER' },
          { charge: '25', paymentResponsibility: 'SPLIT', senderPartialPayment: '10' },
        ),
      ),
    ).toBeNull();
  });

  it('prices each Staff shipment separately for sender payment, To Be Paid and Staff recipients', () => {
    const values = booking(
      { charge: '25', paymentResponsibility: 'SENDER' },
      { charge: '25', paymentResponsibility: 'RECEIVER' },
      { charge: '0' },
    );
    values.sender.customerType = 5;
    values.parcels[0]!.receiver.customerType = 0;
    values.parcels[1]!.receiver.customerType = 1;
    values.parcels[2]!.receiver.customerType = 5;
    expect(check(values)).toBeNull();
    values.parcels[0]!.charge = '0';
    expect(check(values)).toContain('at least');
  });

  it('names the parcel for charge-policy errors', () => {
    expect(check(booking({ charge: '30' }, { charge: '0' }))).toBe(
      'Parcel 2: Parcel charge must be at least GHS 0.01',
    );
  });

  it('requires a split part-payment below the charge', () => {
    expect(check(booking({ charge: '25', paymentResponsibility: 'SPLIT' }))).toBe(
      'Sender partial payment is required for parcel 1',
    );
    expect(
      check(booking({ charge: '25', paymentResponsibility: 'SPLIT', senderPartialPayment: '25' })),
    ).toBe('Sender partial payment must be less than total charge for parcel 1');
  });
});

describe('hasTypedParcelField (unsaved-changes prompt)', () => {
  it('ignores fields the form fills in by itself', () => {
    expect(hasTypedParcelField(undefined)).toBe(false);
    expect(hasTypedParcelField({ relatedStaffId: true, destinationLocationName: true })).toBe(
      false,
    );
  });

  it('counts anything a person typed or chose', () => {
    expect(hasTypedParcelField({ parcelDetails: true })).toBe(true);
    expect(hasTypedParcelField({ receiver: { telephone: true } })).toBe(true);
  });
});
