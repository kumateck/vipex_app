import { describe, expect, it } from 'bun:test';
import {
  isMeetingOpen,
  meetingLink,
  meetingStatusLabel,
  meetingWhenWithRepeat,
  parseGuestList,
} from './meeting-format';

describe('meetingLink', () => {
  it('builds the shared link and personal guest links', () => {
    expect(meetingLink('https://app.example.test', 'abc-defg-hij')).toBe(
      'https://app.example.test/meet/abc-defg-hij',
    );
    expect(meetingLink('https://app.example.test/x', 'abc-defg-hij', 'tok')).toBe(
      'https://app.example.test/meet/abc-defg-hij?invite=tok',
    );
  });
});

describe('parseGuestList', () => {
  it('reads names, emails and "Name <email>" entries', () => {
    expect(parseGuestList('Ama Mensah <ama@x.test>, kofi@y.test\nEsi;  ')).toEqual([
      { name: 'Ama Mensah', email: 'ama@x.test' },
      { name: 'kofi', email: 'kofi@y.test' },
      { name: 'Esi', email: null },
    ]);
  });
});

describe('status helpers', () => {
  it('labels statuses and knows which meetings are open', () => {
    expect(meetingStatusLabel('live')).toBe('In progress');
    expect(isMeetingOpen('scheduled')).toBe(true);
    expect(isMeetingOpen('cancelled')).toBe(false);
  });
});

describe('meetingWhenWithRepeat', () => {
  it('adds the repeat rule only for a series', () => {
    const meeting = { startsAt: '2026-12-07T09:00:00.000Z', durationMinutes: 60 };
    expect(meetingWhenWithRepeat({ ...meeting, recurrence: 'none' }, 'en-GB')).not.toContain(
      'Every',
    );
    const series = meetingWhenWithRepeat({ ...meeting, recurrence: 'weekly' }, 'en-GB');
    expect(series.startsWith('Next: ')).toBe(true);
    expect(series.endsWith('Every week on Monday')).toBe(true);
  });
});
