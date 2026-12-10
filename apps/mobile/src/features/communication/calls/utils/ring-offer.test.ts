import { describe, expect, it } from 'bun:test';
import { ringBody, ringOfferFromPush, ringTimeLeft, ringTitle } from './ring-offer';

describe('ringOfferFromPush', () => {
  it('reads a ring push sent as text values', () => {
    expect(
      ringOfferFromPush({
        type: 'communication.call',
        ring: 'true',
        callId: 'c1',
        callType: 'video',
        callerName: 'Ama',
        isGroup: 'false',
        createdAt: '2026-12-07T10:00:00.000Z',
      }),
    ).toEqual({
      callId: 'c1',
      callType: 'video',
      callerName: 'Ama',
      isGroup: false,
      createdAt: '2026-12-07T10:00:00.000Z',
    });
  });

  it('ignores other pushes and rings without a call id', () => {
    expect(ringOfferFromPush({ type: 'communication.message', ring: 'true' })).toBeNull();
    expect(ringOfferFromPush({ type: 'communication.call', callId: 'c1' })).toBeNull();
    expect(ringOfferFromPush({ type: 'communication.call', ring: 'true' })).toBeNull();
    expect(ringOfferFromPush(null)).toBeNull();
  });

  it('falls back to a voice call from someone', () => {
    const offer = ringOfferFromPush({ type: 'communication.call', ring: true, callId: 'c2' });
    expect(offer?.callType).toBe('audio');
    expect(offer?.callerName).toBe('Someone');
    expect(offer?.isGroup).toBe(false);
  });
});

describe('ringTimeLeft', () => {
  const created = '2026-12-07T10:00:00.000Z';
  const start = Date.parse(created);
  it('counts down the 45 second window', () => {
    expect(ringTimeLeft(created, start + 10_000)).toBe(35_000);
    expect(ringTimeLeft(created, start + 60_000)).toBe(0);
  });
  it('rings the full window without a start time', () => {
    expect(ringTimeLeft(null, start)).toBe(45_000);
  });
});

describe('ring text', () => {
  it('names direct and group calls', () => {
    expect(ringTitle({ callType: 'audio', isGroup: false })).toBe('Incoming voice call');
    expect(ringTitle({ callType: 'video', isGroup: true })).toBe('Incoming group video call');
    expect(ringBody({ callerName: 'Kofi', isGroup: true })).toBe('Kofi is calling the group.');
  });
});
