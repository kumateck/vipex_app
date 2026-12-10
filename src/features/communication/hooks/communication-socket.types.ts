import type {
  CommunicationCallSession,
  CommunicationMessage,
  CommunicationPresence,
} from '../api/communication.api';

export type CommunicationCallParticipantPayload = {
  userId: string;
  displayName?: string;
  joinedAt: string;
  isMuted: boolean;
  isVideoOff: boolean;
};

export type CommunicationCallParticipantsPayload = {
  callId: string;
  participants: CommunicationCallParticipantPayload[];
};

export type CommunicationThreadCreatedPayload = { id: string; threadType: string; userId: string };

export type CommunicationTypingPayload = {
  threadId: string;
  userId: string;
  isTyping: boolean;
  at: string;
};

export type CommunicationThreadReadPayload = {
  threadId: string;
  userId: string;
  lastReadMessageAt: string | null;
};

export type CommunicationMeetingUpdatedPayload = { meetingId: string };
export type CommunicationMeetingLobbyPayload = { meetingId: string; waiting: number };

export type CommunicationSocketEvent =
  | { type: 'communication.thread.created'; payload: CommunicationThreadCreatedPayload }
  | { type: 'communication.message.created'; payload: CommunicationMessage }
  | { type: 'communication.message.updated'; payload: CommunicationMessage }
  | { type: 'communication.thread.read'; payload: CommunicationThreadReadPayload }
  | { type: 'communication.call.created'; payload: CommunicationCallSession }
  | { type: 'communication.call.updated'; payload: CommunicationCallSession }
  | {
      type: 'communication.call.participants.updated';
      payload: CommunicationCallParticipantsPayload;
    }
  | { type: 'communication.presence.updated'; payload: CommunicationPresence }
  | { type: 'communication.typing.updated'; payload: CommunicationTypingPayload }
  | { type: 'communication.meeting.updated'; payload: CommunicationMeetingUpdatedPayload }
  | { type: 'communication.meeting.lobby'; payload: CommunicationMeetingLobbyPayload }
  | { type: 'pickup-queue.changed' | 'receiver-handover.changed' }
  | { type: 'communication.pong'; payload: { at: string } };

export type UseCommunicationSocketOptions = {
  enabled?: boolean;
  pickupQueue?: boolean;
  onPickupQueueChanged?: () => void;
  onReceiverHandoverChanged?: () => void;
  onThreadCreated?: (payload: CommunicationThreadCreatedPayload) => void;
  onMessageCreated?: (payload: CommunicationMessage) => void;
  /** An existing message changed: edit, delete, pin/star or reaction. */
  onMessageUpdated?: (payload: CommunicationMessage) => void;
  /** Another member read a thread up to `lastReadMessageAt`. */
  onThreadRead?: (payload: CommunicationThreadReadPayload) => void;
  onCallCreated?: (payload: CommunicationCallSession) => void;
  onCallUpdated?: (payload: CommunicationCallSession) => void;
  onCallParticipantsUpdated?: (payload: CommunicationCallParticipantsPayload) => void;
  onPresenceUpdated?: (payload: CommunicationPresence) => void;
  onTypingUpdated?: (payload: CommunicationTypingPayload) => void;
  /** A meeting you host or are invited to changed (created, edited, started, ended). */
  onMeetingUpdated?: (payload: CommunicationMeetingUpdatedPayload) => void;
  /** Host only: someone asked to join, or a request was decided. */
  onMeetingLobby?: (payload: CommunicationMeetingLobbyPayload) => void;
};
