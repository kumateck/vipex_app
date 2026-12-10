import type { MeetingRecurrence } from '@/shared/meetings/recurrence';

export type MeetingStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';

export type MeetingLivekitToken = {
  roomName: string;
  livekitUrl: string;
  token: string;
  identity: string;
  expiresAt: string;
};

export type MeetingInviteeItem = {
  id: string;
  userId: string | null;
  name: string;
  email: string | null;
  isGuest: boolean;
  /** Personal join link token; only the host sees guests' tokens. */
  inviteToken: string | null;
};

export type MeetingItem = {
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
  /** Last day the series may run (inclusive), or null for no end. */
  recurrenceUntil: string | null;
  hostUserId: string;
  hostName: string;
  isHost: boolean;
  inviteeCount: number;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
};

export type MeetingDetail = MeetingItem & { invitees: MeetingInviteeItem[] };

export type MeetingLobbyRequestItem = {
  id: string;
  userId: string | null;
  displayName: string;
  isGuest: boolean;
  status: string;
  createdAt: string;
};

/** What the join page knows before joining; safe to show to anyone with the link. */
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
  /** A group member opened their own call's guest link: open the call instead. */
  | { status: 'in_call'; callId: string }
  | { status: 'declined' }
  | { status: 'not_started'; opensAt: string }
  | { status: 'ended' }
  | { status: 'guests_not_allowed' };

export type MeetingActor = { companyId: string; userId: string };

export type MeetingCreateInput = MeetingActor & {
  title: string;
  description: string | null;
  callType: 'audio' | 'video';
  startsAt: Date | null;
  durationMinutes: number;
  allowGuests: boolean;
  recurrence: MeetingRecurrence;
  recurrenceUntil: Date | null;
  inviteeUserIds: string[];
  guests: Array<{ name: string; email: string | null }>;
};

export type MeetingUpdateInput = MeetingActor & {
  id: string;
  title?: string;
  description?: string | null;
  startsAt?: Date | null;
  durationMinutes?: number;
  allowGuests?: boolean;
  recurrence?: MeetingRecurrence;
  recurrenceUntil?: Date | null;
  addUserIds?: string[];
  addGuests?: Array<{ name: string; email: string | null }>;
  removeInviteeIds?: string[];
};
