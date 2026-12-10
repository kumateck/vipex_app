import { describe, expect, it } from 'bun:test';
import { decideMeetingJoin, isMeetingStale, type MeetingJoinState } from './join-decision';

const NOW = new Date('2026-12-06T12:00:00Z');
const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
const meeting = (patch: Partial<MeetingJoinState> = {}): MeetingJoinState => ({
  status: 'scheduled',
  startsAt: at(60),
  durationMinutes: 30,
  allowGuests: true,
  ...patch,
});

describe('decideMeetingJoin', () => {
  it('lets the host in at any time before the meeting ends', () => {
    expect(decideMeetingJoin(meeting(), { kind: 'host' }, NOW).outcome).toBe('join');
  });

  it('holds invitees until 10 minutes before a scheduled start', () => {
    const early = decideMeetingJoin(meeting(), { kind: 'invitee' }, NOW);
    expect(early.outcome).toBe('not_started');
    if (early.outcome === 'not_started') expect(early.opensAt).toEqual(at(50));
    expect(decideMeetingJoin(meeting({ startsAt: at(9) }), { kind: 'invitee' }, NOW).outcome).toBe(
      'join',
    );
  });

  it('opens early once the host has started the meeting', () => {
    const live = meeting({ status: 'live' });
    expect(decideMeetingJoin(live, { kind: 'invitee' }, NOW).outcome).toBe('join');
    expect(decideMeetingJoin(live, { kind: 'colleague' }, NOW).outcome).toBe('lobby');
  });

  it('sends uninvited people to the lobby and admitted people straight in', () => {
    const instant = meeting({ startsAt: null });
    expect(decideMeetingJoin(instant, { kind: 'guest' }, NOW).outcome).toBe('lobby');
    expect(decideMeetingJoin(instant, { kind: 'colleague' }, NOW).outcome).toBe('lobby');
    expect(decideMeetingJoin(instant, { kind: 'admitted' }, NOW).outcome).toBe('join');
  });

  it('refuses outside guests when guests are off, but not colleagues', () => {
    const closed = meeting({ startsAt: null, allowGuests: false });
    expect(decideMeetingJoin(closed, { kind: 'guest' }, NOW).outcome).toBe('guests_not_allowed');
    expect(decideMeetingJoin(closed, { kind: 'colleague' }, NOW).outcome).toBe('lobby');
  });

  it('treats ended, cancelled and long-past meetings as ended', () => {
    expect(decideMeetingJoin(meeting({ status: 'ended' }), { kind: 'host' }, NOW).outcome).toBe(
      'ended',
    );
    expect(
      decideMeetingJoin(meeting({ status: 'cancelled' }), { kind: 'invitee' }, NOW).outcome,
    ).toBe('ended');
    const past = meeting({ startsAt: at(-200) });
    expect(isMeetingStale(past, NOW)).toBe(true);
    expect(decideMeetingJoin(past, { kind: 'host' }, NOW).outcome).toBe('ended');
    expect(isMeetingStale({ ...past, status: 'live' }, NOW)).toBe(false);
  });
});
