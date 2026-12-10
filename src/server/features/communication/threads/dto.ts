import type { ThreadLastMessage } from './last-message.repository';

export type CommunicationThreadsListInput = {
  companyId: string;
  userId: string;
  threadType?: string | null;
  /** Conference call threads are left out of an unfiltered list unless asked for. */
  includeConference?: boolean;
};

export type CommunicationThreadsCreateInput = {
  companyId: string;
  userId: string;
  threadType: 'direct' | 'group' | 'channel' | 'conference';
  title?: string | null;
  description?: string | null;
  photo?: string | null;
  actorScope?: { branchId?: string | null; locationId?: string | null; branchType?: number | null };
  participantUserIds: string[];
  branchId?: string | null;
  locationId?: string | null;
};

export type CommunicationThreadsItem = {
  id: string;
  companyId: string;
  branchId: string | null;
  locationId: string | null;
  threadType: string;
  title: string | null;
  isPrivate: boolean;
  lastMessageAt: string | null;
  createdAt: string | null;
  participantCount?: number;
  directPeerUserId?: string | null;
  /** The newest message, for the preview line in chat rows. */
  lastMessage?: ThreadLastMessage | null;
};
