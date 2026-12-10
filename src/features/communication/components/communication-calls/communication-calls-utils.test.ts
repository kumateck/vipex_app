import { describe, expect, it } from 'bun:test';
import {
  callDurationLabel,
  callOutcome,
  callOutcomeLabel,
  callTimeLabel,
  matchesFilter,
} from './communication-calls-utils';

const created = '2026-12-06T10:00:00.000Z';
const later = Date.parse(created) + 60_000;
const call = (status: string, startedAt: string | null = null) => ({
  status,
  channelId: null,
  createdAt: created,
  startedAt,
});

describe('call history outcome', () => {
  it('labels completed, missed and unanswered calls by direction', () => {
    expect(callOutcome(call('ended', created), true, later)).toBe('completed');
    expect(callOutcome(call('cancelled'), true, later)).toBe('missed');
    expect(callOutcome(call('cancelled'), false, later)).toBe('cancelled');
    expect(callOutcomeLabel('cancelled', false)).toBe('Not answered');
  });

  it('shows a recorded decline as Declined on both sides, not as missed', () => {
    const declined = { ...call('cancelled'), declinedAt: '2026-12-06T10:00:05.000Z' };
    expect(callOutcome(declined, true, later)).toBe('declined');
    expect(callOutcome(declined, false, later)).toBe('declined');
    expect(callOutcomeLabel('declined', true)).toBe('Declined');
    expect(matchesFilter('missed', true, 'declined')).toBe(false);
  });

  it('turns an unanswered ringing offer into a missed call after 45 seconds', () => {
    expect(callOutcome(call('ringing'), true, Date.parse(created) + 10_000)).toBe('ringing');
    expect(callOutcome(call('ringing'), true, later)).toBe('missed');
    expect(callOutcome(call('active', created), true, later)).toBe('active');
  });

  it('filters incoming, outgoing and missed', () => {
    expect(matchesFilter('missed', true, 'missed')).toBe(true);
    expect(matchesFilter('missed', false, 'cancelled')).toBe(false);
    expect(matchesFilter('outgoing', false, 'completed')).toBe(true);
    expect(matchesFilter('incoming', false, 'completed')).toBe(false);
    expect(matchesFilter('all', false, 'completed')).toBe(true);
  });
});

describe('call history formatting', () => {
  it('formats duration as hh:mm:ss', () => {
    expect(callDurationLabel(created, '2026-12-06T10:01:05.000Z')).toBe('00:01:05');
    expect(callDurationLabel(created, null)).toBeNull();
    expect(callDurationLabel(created, created)).toBeNull();
  });

  it('shows yesterday and older dates compactly', () => {
    const now = new Date('2026-12-07T12:00:00');
    expect(callTimeLabel('2026-12-06T09:00:00', now)).toBe('Yesterday');
    expect(callTimeLabel(null, now)).toBe('');
  });
});
