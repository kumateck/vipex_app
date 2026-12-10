import { canUserAccessCallContextAccessRepo } from '../access/repository';
import { getCommunicationCallByIdRepo } from '../calls/repository';
import { isCallJoinable } from './call-link-service';
import { createSecret } from './codes';
import { closeMeetingRepo, type MeetingRow } from './repository';

type Gate = { ended: boolean; roomName: string | null };

/** The LiveKit room a call uses; the same rule as the call token. */
export function callRoomName(call: { id: string; livekitRoomName: string | null }) {
  return (call.livekitRoomName ?? '').trim() || `call-${call.id}`;
}

/**
 * For a group call's guest link: the call's room, or `ended` once the call is over (the link
 * is closed then too). Ordinary meetings pass through with no room override.
 */
export async function callLinkGate(row: MeetingRow): Promise<Gate> {
  if (!row.callId) return { ended: false, roomName: null };
  const call = await getCommunicationCallByIdRepo({ companyId: row.companyId, id: row.callId });
  if (!call || !isCallJoinable(call)) {
    await closeMeetingRepo(row.id, 'ended');
    return { ended: true, roomName: null };
  }
  return { ended: false, roomName: callRoomName(call) };
}

/** The call id when a signed-in user who opens a call link is already in that group. */
export async function memberCallId(row: MeetingRow, userId: string) {
  if (!row.callId) return null;
  const call = await getCommunicationCallByIdRepo({ companyId: row.companyId, id: row.callId });
  if (!call || !isCallJoinable(call)) return null;
  const member = await canUserAccessCallContextAccessRepo({
    companyId: row.companyId,
    userId,
    threadId: call.threadId,
    channelId: call.channelId,
  });
  return member ? call.id : null;
}

/** A unique LiveKit identity for a guest who joins by a call link (no lobby request). */
export function guestIdentity() {
  return `guest-${createSecret().slice(0, 16)}`;
}
