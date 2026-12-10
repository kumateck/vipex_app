import { describe, expect, it } from 'bun:test';
import type { Meeting } from '../../../meetings/types/meeting.types';
import { meetingsToEventItems } from './meetings-to-events';

const base: Meeting = {
  id: 'm1',
  title: 'Weekly ops',
  description: null,
  callType: 'video',
  status: 'scheduled',
  startsAt: '2026-12-08T09:00:00.000Z',
  durationMinutes: 30,
  joinCode: 'abc-defg-hjk',
  allowGuests: true,
  recurrence: 'none',
  recurrenceUntil: null,
  hostUserId: 'u1',
  hostName: 'Ama',
  isHost: true,
  inviteeCount: 2,
  startedAt: null,
  endedAt: null,
  createdAt: '2026-12-01T09:00:00.000Z',
};
const NOW = new Date('2026-12-06T12:00:00Z').getTime();

describe('meetingsToEventItems', () => {
  it('maps a scheduled meeting to a calendar event that opens the meeting', () => {
    const [item] = meetingsToEventItems([base], {}, NOW);
    expect(item?.meetingId).toBe('m1');
    expect(item?.link).toBe('/meet/abc-defg-hjk');
    expect(item?.status).toBe('scheduled');
    expect(item?.inferredType).toBe('video');
  });

  it('skips instant and cancelled meetings and those outside the range', () => {
    const items = meetingsToEventItems(
      [
        { ...base, id: 'instant', startsAt: null },
        { ...base, id: 'cancelled', status: 'cancelled' },
        { ...base, id: 'late', startsAt: '2027-02-01T09:00:00.000Z' },
      ],
      { toIso: '2026-12-31T23:59:59.000Z' },
      NOW,
    );
    expect(items).toHaveLength(0);
  });

  it('shows every occurrence of a repeating meeting inside the range', () => {
    const items = meetingsToEventItems(
      [{ ...base, recurrence: 'weekly', recurrenceUntil: '2026-12-31T23:59:59.000Z' }],
      { fromIso: '2026-12-01T00:00:00.000Z', toIso: '2027-01-31T00:00:00.000Z' },
      NOW,
    );
    expect(items.map((item) => item.startsAt?.slice(0, 10))).toEqual([
      '2026-12-08',
      '2026-12-15',
      '2026-12-22',
      '2026-12-29',
    ]);
    expect(new Set(items.map((item) => item.messageId)).size).toBe(4);
    expect(items.every((item) => item.link === '/meet/abc-defg-hjk')).toBe(true);
  });
});
