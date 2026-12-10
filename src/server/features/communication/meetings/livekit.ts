import { SignJWT } from 'jose';
import { env } from '@/server/utils/env';
import { BadRequest } from '@/server/utils/http-error';
import { resolveLivekitClientUrl } from '../calls/service';
import type { MeetingLivekitToken } from './dto';

const TOKEN_TTL_SECONDS = 60 * 60 * 4;

/** Room name for a meeting; meetings never share a room with chat calls. */
export function meetingRoomName(meetingId: string) {
  return `meeting-${meetingId}`;
}

/** Signs a LiveKit join token. `identity` is a user id or `guest-<id>` for outside guests. */
export async function signMeetingToken(input: {
  meetingId: string;
  companyId: string;
  /** A group call's room when the meeting is that call's guest link. */
  roomName?: string | null;
  identity: string;
  displayName: string;
  isHost: boolean;
  requestOrigin?: string | null;
}): Promise<MeetingLivekitToken> {
  if (
    (!env.LIVEKIT_URL && !env.LIVEKIT_PUBLIC_URL) ||
    !env.LIVEKIT_API_KEY ||
    !env.LIVEKIT_API_SECRET
  ) {
    throw BadRequest('LiveKit is not configured on this environment');
  }
  const roomName = input.roomName || meetingRoomName(input.meetingId);
  const now = Math.floor(Date.now() / 1000);
  const expiresAtSeconds = now + TOKEN_TTL_SECONDS;
  const token = await new SignJWT({
    video: { roomJoin: true, room: roomName, canPublish: true, canSubscribe: true },
    name: input.displayName,
    metadata: JSON.stringify({
      meetingId: input.meetingId,
      companyId: input.companyId,
      isHost: input.isHost,
      isGuest: input.identity.startsWith('guest-'),
    }),
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(env.LIVEKIT_API_KEY)
    .setSubject(input.identity)
    .setIssuedAt(now)
    .setExpirationTime(expiresAtSeconds)
    .sign(new TextEncoder().encode(env.LIVEKIT_API_SECRET));

  return {
    roomName,
    livekitUrl: resolveLivekitClientUrl(input.requestOrigin),
    token,
    identity: input.identity,
    expiresAt: new Date(expiresAtSeconds * 1000).toISOString(),
  };
}
