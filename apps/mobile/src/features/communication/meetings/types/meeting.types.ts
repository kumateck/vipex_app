import type { MeetingRecurrence } from '@/shared/meetings/recurrence';

/** Meetings as the server sends them (`/v1/communication/meetings`). */
export type MeetingStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';

export type Meeting = {
  id: string;
  title: string;
  description: string | null;
  callType: string;
  status: string;
  startsAt: string | null;
  durationMinutes: number;
  joinCode: string;
  allowGuests: boolean;
  recurrence: MeetingRecurrence;
  recurrenceUntil: string | null;
  hostUserId: string;
  hostName: string;
  isHost: boolean;
  inviteeCount: number;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
};

export type MeetingInvitee = {
  id: string;
  userId: string | null;
  name: string;
  email: string | null;
  isGuest: boolean;
  inviteToken: string | null;
};

export type MeetingDetail = Meeting & { invitees: MeetingInvitee[] };

export type MeetingLobbyRequest = {
  id: string;
  userId: string | null;
  displayName: string;
  isGuest: boolean;
  status: string;
  createdAt: string;
};

export type MeetingToken = {
  roomName: string;
  livekitUrl: string;
  token: string;
  identity: string;
  expiresAt: string;
};

export type MeetingJoinResult =
  | { status: 'joined'; meetingId: string; title: string; isHost: boolean; livekit: MeetingToken }
  | { status: 'waiting'; requestKey: string }
  | { status: 'in_call'; callId: string }
  | { status: 'declined' }
  | { status: 'not_started'; opensAt: string }
  | { status: 'ended' }
  | { status: 'guests_not_allowed' };

export type JoinedMeeting = Extract<MeetingJoinResult, { status: 'joined' }>;

export type MeetingScope = 'upcoming' | 'past';
