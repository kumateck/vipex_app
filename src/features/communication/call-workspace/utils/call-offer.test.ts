import { describe, expect, it } from 'bun:test';
import type { CommunicationCallSession } from '../../api/communication.api';
import { findIncomingOffer, RING_DURATION_MS, ringExpiry } from './call-offer';

const created = '2026-12-06T10:00:00.000Z';
const start = Date.parse(created);

function call(overrides: Partial<CommunicationCallSession> = {}): CommunicationCallSession {
  return {
    id: 'call-1',
    companyId: 'company',
    threadId: 'thread-1',
    chatThreadId: null,
    channelId: null,
    initiatorUserId: 'caller',
    callType: 'audio',
    status: 'ringing',
    livekitRoomName: null,
    startedAt: null,
    answeredAt: null,
    endedAt: null,
    createdAt: created,
    updatedAt: created,
    ...overrides,
  };
}

const none = new Set<string>();

describe('incoming call offers', () => {
  it('rings for 45 seconds from creation', () => {
    expect(ringExpiry(created)).toBe(start + RING_DURATION_MS);
    expect(ringExpiry(null)).toBe(0);
  });

  it('shows a ringing offer from someone else', () => {
    const offer = findIncomingOffer([call()], { userId: 'me', dismissed: none, now: start + 1000 });
    expect(offer?.id).toBe('call-1');
  });

  it('hides the offer once it expires', () => {
    const now = start + RING_DURATION_MS;
    expect(findIncomingOffer([call()], { userId: 'me', dismissed: none, now })).toBeUndefined();
  });

  it('hides a declined (dismissed) offer', () => {
    const dismissed = new Set(['call-1']);
    expect(findIncomingOffer([call()], { userId: 'me', dismissed, now: start })).toBeUndefined();
  });

  it('hides answered, own, channel and non-ringing calls', () => {
    const input = { userId: 'me', dismissed: none, now: start };
    expect(findIncomingOffer([call({ answeredAt: created })], input)).toBeUndefined();
    expect(findIncomingOffer([call({ initiatorUserId: 'me' })], input)).toBeUndefined();
    expect(findIncomingOffer([call({ channelId: 'voice' })], input)).toBeUndefined();
    expect(findIncomingOffer([call({ status: 'active' })], input)).toBeUndefined();
    expect(findIncomingOffer(undefined, input)).toBeUndefined();
  });
});
