import { describe, expect, test } from 'bun:test';
import type { RiderDoorstepRecord } from '@mobile/types/parcels';
import { getRiderHandoverReceiver } from './rider-handover-receiver';

const delivery = { receiverId: 'main', secondReceiverId: 'cashier-added' } as RiderDoorstepRecord;
describe('rider receiver selection', () => {
  test('main selection preserves the saved second receiver association', () => {
    expect(getRiderHandoverReceiver('main', delivery)).toEqual({
      error: null,
      input: { handoverTarget: 'main' },
    });
  });
  test('selects only the second receiver already linked to the parcel', () => {
    expect(getRiderHandoverReceiver('second', delivery)).toEqual({
      error: null,
      input: { handoverTarget: 'second', secondReceiverId: 'cashier-added' },
    });
  });
  test('requires a saved second receiver for a second-receiver handover', () => {
    const result = getRiderHandoverReceiver('second', { ...delivery, secondReceiverId: null });
    expect(result.error).toContain('saved second receiver');
    expect(result.input.secondReceiverId).toBeUndefined();
  });
  test('does not accept the main receiver as the second receiver', () => {
    expect(
      getRiderHandoverReceiver('second', { ...delivery, secondReceiverId: 'main' }).error,
    ).toBeTruthy();
  });
});
