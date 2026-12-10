import { ringExpiry } from './call-state';

/** What the incoming call notification shows and acts on. */
export type RingOffer = {
  callId: string;
  callType: 'audio' | 'video';
  callerName: string;
  isGroup: boolean;
  createdAt: string | null;
};

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Reads a ring push's data (FCM sends every value as text); null when it is not a ring. */
export function ringOfferFromPush(data: Record<string, unknown> | undefined | null) {
  if (!data || text(data.type) !== 'communication.call') return null;
  if (String(data.ring) !== 'true') return null;
  const callId = text(data.callId);
  if (!callId) return null;
  const offer: RingOffer = {
    callId,
    callType: text(data.callType) === 'video' ? 'video' : 'audio',
    callerName: text(data.callerName) || 'Someone',
    isGroup: String(data.isGroup) === 'true',
    createdAt: text(data.createdAt) || null,
  };
  return offer;
}

/** How long the notification may stay up: what is left of the 45 second ring window. */
export function ringTimeLeft(createdAt: string | null, now: number) {
  const expiry = ringExpiry(createdAt);
  // Without a start time, ring for the full window.
  if (!expiry) return 45_000;
  return Math.max(0, expiry - now);
}

export function ringTitle(offer: Pick<RingOffer, 'callType' | 'isGroup'>) {
  const kind = offer.callType === 'video' ? 'video call' : 'voice call';
  return offer.isGroup ? `Incoming group ${kind}` : `Incoming ${kind}`;
}

export function ringBody(offer: Pick<RingOffer, 'callerName' | 'isGroup'>) {
  return offer.isGroup
    ? `${offer.callerName} is calling the group.`
    : `${offer.callerName} is calling you.`;
}
