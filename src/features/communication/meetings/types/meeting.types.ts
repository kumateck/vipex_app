import type { MeetingRecurrence } from '@/shared/meetings/recurrence';

export type MeetingStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';

export type MeetingLivekitToken = {
  roomName: string;
  livekitUrl: string;
  token: string;
  identity: string;
  expiresAt: string;
};

export type MeetingInvitee = {
  id: string;
  userId: string | null;
  name: string;
  email: string | null;
  isGuest: boolean;
  inviteToken: string | null;
};

export type Meeting = {
  id: string;
  title: string;
  description: string | null;
  callType: 'audio' | 'video' | string;
  status: MeetingStatus | string;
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

export type MeetingDetail = Meeting & { invitees: MeetingInvitee[] };

export type MeetingLobbyRequest = {
  id: string;
  userId: string | null;
  displayName: string;
  isGuest: boolean;
  status: string;
  createdAt: string;
};

export type MeetingPublicSummary = {
  title: string;
  hostName: string;
  callType: string;
  status: string;
  startsAt: string | null;
  durationMinutes: number;
  allowGuests: boolean;
};

export type MeetingJoinResult =
  | {
      status: 'joined';
      meetingId: string;
      title: string;
      isHost: boolean;
      livekit: MeetingLivekitToken;
    }
  | { status: 'waiting'; requestKey: string }
  /** A group member opened their own call's guest link: the call opens instead. */
  | { status: 'in_call'; callId: string }
  | { status: 'declined' }
  | { status: 'not_started'; opensAt: string }
  | { status: 'ended' }
  | { status: 'guests_not_allowed' };

export type MeetingGuestInput = { name: string; email: string | null };

export type MeetingCreateBody = {
  title: string;
  description: string | null;
  callType: 'audio' | 'video';
  startsAt: string | null;
  durationMinutes: number;
  allowGuests: boolean;
  recurrence?: MeetingRecurrence;
  recurrenceUntil?: string | null;
  inviteeUserIds: string[];
  guests: MeetingGuestInput[];
};

export type MeetingUpdateBody = Partial<
  Pick<
    MeetingCreateBody,
    | 'title'
    | 'description'
    | 'startsAt'
    | 'durationMinutes'
    | 'allowGuests'
    | 'recurrence'
    | 'recurrenceUntil'
  >
> & {
  addUserIds?: string[];
  addGuests?: MeetingGuestInput[];
  removeInviteeIds?: string[];
};
