import type { CommunicationThread } from '@mobile/types/communication';

export type DirectorySegment =
  | 'chats'
  | 'groups'
  | 'calls'
  | 'meetings'
  | 'colleagues'
  | 'requests'
  | 'channels';

/** One conversation row in the Workplace directory. */
export type DirectoryConversation = {
  key: string;
  thread: CommunicationThread;
  kind: 'direct' | 'group';
  title: string;
  subtitle: string | null;
  preview: string;
  time: string | null;
  sortAt: number;
  unread: number;
  mentions: number;
  typing: boolean;
};
