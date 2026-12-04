import { describe, expect, test } from 'bun:test';
import { createInitialSelfServiceFormValues } from '../types/self-service-form.types';
import {
  findDuplicateReceiver,
  readReceiverEntry,
  toGroupReceivers,
  withReceiverEntry,
} from './self-service-receiver-entry';

const entry = (phone: string, value = '1,250.50') => ({
  receiver: { fullname: ' Kofi Asante ', phone, phone2: '', customerId: '' },
  destinationBranchId: 'kumasi',
  parcelContent: ' Shoes ',
  parcelValue: value,
});

describe('self-service receiver entries', () => {
  test('copies the receiver, destination and parcel in and out of the form', () => {
    const values = withReceiverEntry(createInitialSelfServiceFormValues(), entry('0205550101'));
    expect(values.destinationBranchId).toBe('kumasi');
    expect(values.sender.fullname).toBe('');
    expect(readReceiverEntry(values)).toEqual(entry('0205550101'));
  });

  test('builds the group payload with trimmed text and numeric values', () => {
    expect(toGroupReceivers([entry('020 555 0101')])).toEqual([
      {
        receiver: { fullname: 'Kofi Asante', phone: '0205550101', phone2: null, customerId: null },
        destinationBranchId: 'kumasi',
        parcelContent: 'Shoes',
        parcelValueCedis: 1250.5,
      },
    ]);
  });

  test('reports another entry with the same receiver phone', () => {
    const entries = [entry('0205550101'), entry('0245550202')];
    expect(findDuplicateReceiver(entries, '020 555 0101', null)).toBe(1);
    expect(findDuplicateReceiver(entries, '0205550101', 0)).toBeNull();
    expect(findDuplicateReceiver(entries, '', null)).toBeNull();
  });
});
