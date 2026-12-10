export type ChatContact = {
  id: string;
  fullname: string;
  initials: string;
  roleName: string | null;
  branchName: string | null;
  locationName: string | null;
  threadId: string | null;
  lastMessageAt: string | null;
  /** Preview of the newest message, such as "You: See you at 3". */
  lastMessageLine: string | null;
  draftMessage: string | null;
  unreadCount: number;
  mentionCount: number;
  isOnline: boolean;
  isTyping: boolean;
  requiresRequest: boolean;
};

export type WorkplaceTab = 'chats' | 'groups' | 'colleagues' | 'requests';

/** The directory search field; the Find tool focuses it. */
export const WORKPLACE_SEARCH_ID = 'workplace-directory-search';
