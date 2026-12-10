export type CommunicationThread = {
  id: string;
  companyId: string;
  branchId: string | null;
  locationId: string | null;
  threadType: 'direct' | 'group' | 'channel' | string;
  title: string | null;
  isPrivate: boolean;
  lastMessageAt: string | null;
  createdAt: string | null;
  participantCount?: number;
  directPeerUserId?: string | null;
  /** Newest message, for the row preview; absent on older servers. */
  lastMessage?: CommunicationThreadLastMessage | null;
};

export type CommunicationThreadLastMessage = {
  senderUserId: string | null;
  messageType: string;
  /** Up to 120 characters of text; null for attachments, calls and deleted messages. */
  preview: string | null;
  deleted: boolean;
  createdAt: string;
};

export type CommunicationMessage = {
  id: string;
  threadId: string;
  senderUserId: string | null;
  senderName?: string | null;
  messageType: string;
  body: string | null;
  metadataJson: unknown;
  replyToMessageId?: string | null;
  editedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string | null;
};

export type CommunicationUnreadCount = {
  threadId: string;
  unreadCount: number;
  mentionCount: number;
  lastReadAt: string | null;
  lastMessageAt: string | null;
};

export type CommunicationChannelUnreadCount = {
  channelId: string;
  unreadCount: number;
  mentionCount: number;
  lastReadAt: string | null;
  latestActivityAt: string | null;
};

export type CommunicationMeeting = {
  messageId: string;
  threadId: string;
  threadTitle: string | null;
  threadType: string;
  senderUserId: string | null;
  body: string | null;
  title: string;
  link: string | null;
  startsAt: string | null;
  metadataJson: unknown;
  createdAt: string | null;
};

export type CommunicationCallSession = {
  id: string;
  companyId: string;
  threadId: string | null;
  chatThreadId: string | null;
  channelId: string | null;
  initiatorUserId: string | null;
  callType: 'audio' | 'video' | string;
  status: string;
  livekitRoomName: string | null;
  startedAt: string | null;
  answeredAt?: string | null;
  /** Set when the callee declined a direct offer. */
  declinedAt?: string | null;
  declinedByUserId?: string | null;
  endedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CommunicationPresence = {
  id: string;
  userId: string;
  status: 'online' | 'away' | 'busy' | 'offline' | string;
  lastSeenAt: string | null;
  updatedAt: string | null;
};

export type CommunicationEngagementRequest = {
  id: string;
  companyId: string;
  requesterUserId: string;
  targetUserId: string;
  status: 'pending' | 'approved' | 'declined' | string;
  reasonCode: string | null;
  reasonNote: string | null;
  linkedEntityType: string | null;
  linkedEntityId: string | null;
  scope: 'temporary' | 'persistent' | string;
  approvedBy: string | null;
  approvedAt: string | null;
  declinedBy: string | null;
  declinedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  requesterFullname?: string | null;
  requesterRoleName?: string | null;
  requesterBranchName?: string | null;
  requesterLocationName?: string | null;
  targetFullname?: string | null;
  targetRoleName?: string | null;
  targetBranchName?: string | null;
  targetLocationName?: string | null;
};

export type CommunicationEngagementTarget = {
  id: string;
  fullname: string;
  roleName: string | null;
  branchName: string | null;
  locationName: string | null;
};

export type CommunicationChannel = {
  id: string;
  companyId: string;
  branchId: string | null;
  locationId: string | null;
  name: string;
  description: string | null;
  channelType: 'text' | 'voice' | string;
  visibility: 'public' | 'private' | string;
  isCallEnabled: boolean;
  isAnnouncementOnly: boolean;
  threadId: string | null;
  maxParticipants: number | null;
  isArchived: boolean;
  archivedAt: string | null;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  participantCount: number;
  participantUserIds?: string[];
};

export type CommunicationLivekitToken = {
  callId: string;
  roomName: string;
  livekitUrl: string;
  token: string;
  expiresAt: string;
};

export type CommunicationVoiceJoin = {
  call: CommunicationCallSession;
  livekit: CommunicationLivekitToken;
};
