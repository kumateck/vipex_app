import { describe, expect, it } from 'bun:test';
import type { CallSession } from '../types/call.types';
import {
  callPhase,
  elapsedLabel,
  endedLabel,
  findIncomingOffer,
  isTerminalCall,
  mergeCall,
  RING_DURATION_MS,
  ringExpiry,
  statusOnLeave,
} from './call-state';

const NOW = Date.parse('2026-12-07T10:00:00.000Z');

function call(overrides: Partial<CallSession> = {}): CallSession {
  return {
    id: 'call-1',
    threadId: 'thread-1',
    channelId: null,
    initiatorUserId: 'kofi',
    callType: 'audio',
    status: 'ringing',
    livekitRoomName: 'room-1',
    startedAt: null,
    answeredAt: null,
    declinedAt: null,
    declinedByUserId: null,
    endedAt: null,
    createdAt: new Date(NOW - 5_000).toISOString(),
    ...overrides,
  };
}

const offerInput = { userId: 'ama', dismissed: new Set<string>(), now: NOW };

describe('ringExpiry', () => {
  it('adds the ring window to the creation time', () => {
    expect(ringExpiry('2026-12-07T10:00:00.000Z')).toBe(NOW + RING_DURATION_MS);
  });

  it('is zero for a missing or broken time', () => {
    expect(ringExpiry(null)).toBe(0);
    expect(ringExpiry('not a date')).toBe(0);
  });
});

describe('findIncomingOffer', () => {
  it('finds a ringing call someone else started', () => {
    expect(findIncomingOffer([call()], offerInput)?.id).toBe('call-1');
  });

  it('skips calls I started, answered, dismissed, channel or expired calls', () => {
    expect(findIncomingOffer([call({ initiatorUserId: 'ama' })], offerInput)).toBeUndefined();
    expect(findIncomingOffer([call({ answeredAt: 'x' })], offerInput)).toBeUndefined();
    expect(findIncomingOffer([call({ channelId: 'c' })], offerInput)).toBeUndefined();
    expect(findIncomingOffer([call({ status: 'active' })], offerInput)).toBeUndefined();
    expect(
      findIncomingOffer([call()], { ...offerInput, dismissed: new Set(['call-1']) }),
    ).toBeUndefined();
    const old = new Date(NOW - RING_DURATION_MS - 1).toISOString();
    expect(findIncomingOffer([call({ createdAt: old })], offerInput)).toBeUndefined();
  });
});

describe('callPhase', () => {
  it('is connecting until media connects', () => {
    expect(callPhase({ call: call(), currentUserId: 'kofi', mediaConnected: false })).toBe(
      'connecting',
    );
  });

  it('rings for the caller until someone answers', () => {
    expect(callPhase({ call: call(), currentUserId: 'kofi', mediaConnected: true })).toBe(
      'ringing',
    );
    expect(
      callPhase({ call: call({ status: 'active' }), currentUserId: 'kofi', mediaConnected: true }),
    ).toBe('connected');
  });

  it('is ended for a finished call', () => {
    expect(isTerminalCall(call({ status: 'cancelled' }))).toBe(true);
    expect(
      callPhase({ call: call({ status: 'ended' }), currentUserId: 'ama', mediaConnected: true }),
    ).toBe('ended');
  });
});

describe('statusOnLeave', () => {
  it('ends or cancels a direct call', () => {
    const base = { isGroup: false, currentUserId: 'ama' };
    expect(statusOnLeave({ ...base, call: call({ status: 'active' }) })).toBe('ended');
    expect(statusOnLeave({ ...base, call: call() })).toBe('cancelled');
  });

  it('only leaves a live group call, but cancels a group call the caller is still ringing', () => {
    expect(
      statusOnLeave({ call: call({ status: 'active' }), isGroup: true, currentUserId: 'ama' }),
    ).toBeNull();
    expect(statusOnLeave({ call: call(), isGroup: true, currentUserId: 'kofi' })).toBe('cancelled');
  });

  it('does nothing for a finished call', () => {
    expect(
      statusOnLeave({ call: call({ status: 'ended' }), isGroup: false, currentUserId: 'ama' }),
    ).toBeNull();
  });
});

describe('labels', () => {
  it('formats elapsed time', () => {
    expect(elapsedLabel(new Date(NOW - 65_000).toISOString(), NOW)).toBe('01:05');
    expect(elapsedLabel(new Date(NOW - 3_725_000).toISOString(), NOW)).toBe('1:02:05');
    expect(elapsedLabel(null, NOW)).toBeNull();
  });

  it('says declined when the other person declined', () => {
    expect(endedLabel(call({ declinedAt: 'x' }))).toBe('Call declined');
    expect(endedLabel(call())).toBe('Call ended');
  });
});

describe('mergeCall', () => {
  it('merges updates for the same call only', () => {
    expect(mergeCall(call(), call({ status: 'active' }))?.status).toBe('active');
    expect(mergeCall(call(), call({ id: 'other', status: 'active' }))?.status).toBe('ringing');
    expect(mergeCall(null, call())).toBeNull();
  });
});
