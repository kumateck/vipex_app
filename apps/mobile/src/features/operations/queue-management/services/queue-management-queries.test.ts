import { describe, expect, test } from 'bun:test';
import { buildQueueParcelLookup } from './queue-management-queries';
import { buildQueueShareMessages, nextQueueTicketIds, queueCardShareContext } from '../utils';

describe('mobile pickup queue', () => {
  test('looks up an exact queue code and preserves ordinary search', () => {
    expect(buildQueueParcelLookup(' t-12-03-105 ')).toEqual({ parcelCode: 'T-12-03-105' });
    expect(buildQueueParcelLookup('0241234567')).toEqual({ search: '0241234567' });
  });

  test('skips held tickets and chooses the next customer at each location', () => {
    expect([
      ...nextQueueTicketIds([
        { id: 'a1', locationId: 'a', holdComment: 'Customer away' },
        { id: 'b1', locationId: 'b' },
        { id: 'a2', locationId: 'a' },
        { id: 'a3', locationId: 'a' },
      ]),
    ]).toEqual(['b1', 'a2']);
  });

  test('shares the ticket pickup location and contact in both formats', () => {
    const context = queueCardShareContext({
      queueCode: 'P-12-03-201',
      bookingCode: 'BOOKING',
      pickupLocationName: 'Anloga Junction',
      pickupLocationPhone: '0241234567',
    });
    const messages = buildQueueShareMessages(context);
    for (const message of [messages.short, messages.full]) {
      expect(message).toContain('Pickup location: Anloga Junction');
      expect(message).toContain('Pickup contact: 0241234567');
    }
  });
});
