import type { CommunicationMessage } from '@mobile/types/communication';

export type ConversationMessage = CommunicationMessage & {
  _optimistic?: boolean;
  _failed?: boolean;
};

export type TimelineRow =
  | { type: 'day'; key: string; label: string }
  | {
      type: 'message';
      key: string;
      message: ConversationMessage;
      /** First of a run from the same sender: shows the sender name in groups. */
      firstInCluster: boolean;
      /** Last of the run: the bubble gets its tail and more space below. */
      lastInCluster: boolean;
    };

export type ReactionSummary = { emoji: string; count: number; mine: boolean };

export type ReadState = { userId: string; lastReadMessageAt: string | null };

export type MessageFlag = 'pinnedByUserIds' | 'starredByUserIds';

export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'other';
