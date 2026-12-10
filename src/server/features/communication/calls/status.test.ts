import { describe, expect, it } from 'bun:test';
import {
  CALL_RING_DURATION_MS,
  canTransitionCommunicationCallStatus,
  isExpiredCallOffer,
  shouldActivateCallOnJoin,
} from './status';

const createdAt = '2026-12-06T10:00:00.000Z';
const start = Date.parse(createdAt);
const offer = { status: 'ringing', createdAt, channelId: null, initiatorUserId: 'caller' };

describe('call status rules', () => {
  it('expires a direct offer after the ring window', () => {
    expect(isExpiredCallOffer(offer, start + CALL_RING_DURATION_MS - 1)).toBe(false);
    expect(isExpiredCallOffer(offer, start + CALL_RING_DURATION_MS)).toBe(true);
    expect(isExpiredCallOffer({ ...offer, channelId: 'voice' }, start + 999_999)).toBe(false);
    expect(isExpiredCallOffer({ ...offer, createdAt: null }, start)).toBe(true);
  });

  it('activates when the callee joins, never when the caller joins', () => {
    expect(shouldActivateCallOnJoin(offer, 'callee', start + 1000)).toBe(true);
    expect(shouldActivateCallOnJoin(offer, 'caller', start + 1000)).toBe(false);
    expect(shouldActivateCallOnJoin(offer, 'callee', start + CALL_RING_DURATION_MS)).toBe(false);
  });

  it('moves ringing → active → ended and keeps terminal states final', () => {
    expect(canTransitionCommunicationCallStatus('ringing', 'active')).toBe(true);
    expect(canTransitionCommunicationCallStatus('ringing', 'cancelled')).toBe(true);
    expect(canTransitionCommunicationCallStatus('active', 'ended')).toBe(true);
    expect(canTransitionCommunicationCallStatus('ended', 'active')).toBe(false);
    expect(canTransitionCommunicationCallStatus('cancelled', 'ringing')).toBe(false);
    expect(canTransitionCommunicationCallStatus('bogus', 'ended')).toBe(false);
  });
});
