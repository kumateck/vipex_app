import { apiRequest } from '@mobile/lib/api';
import type {
  Meeting,
  MeetingDetail,
  MeetingJoinResult,
  MeetingLobbyRequest,
  MeetingScope,
} from '../types/meeting.types';

const base = '/communication/meetings';

export function listMeetings(token: string, scope: MeetingScope) {
  return apiRequest<Meeting[]>({ path: base, query: { scope }, token });
}

export function getMeeting(token: string, id: string) {
  return apiRequest<MeetingDetail>({ path: `${base}/${encodeURIComponent(id)}`, token });
}

/** Cancel (before it starts) or end the meeting; host only. */
export function closeMeeting(token: string, id: string, action: 'cancel' | 'end') {
  return apiRequest<MeetingDetail>({
    path: `${base}/${encodeURIComponent(id)}/${action}`,
    method: 'POST',
    token,
  });
}

/** Joins as the signed-in user; colleagues who were not invited wait in the lobby. */
export function joinMeeting(token: string, code: string, askAgain = false) {
  return apiRequest<MeetingJoinResult>({
    path: `${base}/join/${encodeURIComponent(code)}`,
    method: 'POST',
    token,
    body: { askAgain },
  });
}

export function listMeetingLobby(token: string, id: string) {
  return apiRequest<MeetingLobbyRequest[]>({
    path: `${base}/${encodeURIComponent(id)}/lobby`,
    token,
  });
}

export function decideMeetingLobby(
  token: string,
  input: { id: string; requestId: string; decision: 'admitted' | 'declined' },
) {
  return apiRequest<MeetingLobbyRequest[]>({
    path: `${base}/${encodeURIComponent(input.id)}/lobby/${encodeURIComponent(input.requestId)}`,
    method: 'POST',
    token,
    body: { decision: input.decision },
  });
}
