import type { CommunicationCallSession } from '@mobile/types/communication';

export type CallType = 'audio' | 'video';

export type CallStatus = 'pending' | 'ringing' | 'active' | 'ended' | 'cancelled';

/** A call as the server sends it (REST and the live socket). */
export type CallSession = CommunicationCallSession;

export type CallToken = {
  callId: string;
  roomName: string;
  livekitUrl: string;
  token: string;
  expiresAt: string;
};

export type CallParticipant = {
  userId: string;
  displayName?: string;
  joinedAt: string;
  isMuted: boolean;
  isVideoOff: boolean;
};

/** Who and what the call is about, for the call screens. */
export type CallContext = {
  threadId: string;
  title: string;
  isGroup: boolean;
};

export type CallPhase = 'connecting' | 'ringing' | 'connected' | 'ended';
