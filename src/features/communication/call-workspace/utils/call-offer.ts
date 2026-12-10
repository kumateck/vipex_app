import type { CommunicationCallSession } from '../../api/communication.api';
import { classifyMediaError } from './media-error';

export const RING_DURATION_MS = 45_000;

export function ringExpiry(createdAt: string | null) {
  return createdAt ? Date.parse(createdAt) + RING_DURATION_MS : 0;
}

/** The ringing direct/group offer this user should see, or undefined. */
export function findIncomingOffer(
  calls: ReadonlyArray<CommunicationCallSession> | undefined,
  input: { userId: string; dismissed: ReadonlySet<string>; now: number },
) {
  return calls?.find(
    (call) =>
      call.status === 'ringing' &&
      !call.channelId &&
      !call.answeredAt &&
      Boolean(call.initiatorUserId) &&
      call.initiatorUserId !== input.userId &&
      !input.dismissed.has(call.id) &&
      ringExpiry(call.createdAt) > input.now,
  );
}

/** Opens and releases the microphone once so the browser prompt appears before joining. */
export async function checkMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia)
    throw new DOMException('Microphone access requires a secure connection.', 'NotSupportedError');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  for (const track of stream.getTracks()) track.stop();
}

/** `checkMicrophone`, failing with the plain-language message every call entry point shows. */
export async function requireMicrophone() {
  try {
    await checkMicrophone();
  } catch (cause) {
    throw new Error(classifyMediaError(cause, 'microphone').message);
  }
}
