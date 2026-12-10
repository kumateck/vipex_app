import { skipToken } from '@reduxjs/toolkit/query';
import { useCallback, useState } from 'react';
import {
  type CommunicationMessageFlag,
  useListCommunicationFlaggedMessagesQuery,
} from '../../../api/communication-message-actions.api';

export type FlaggedPanel = 'pinned' | 'starred';

const FLAG_FOR_PANEL: Record<FlaggedPanel, CommunicationMessageFlag> = {
  pinned: 'pinnedByUserIds',
  starred: 'starredByUserIds',
};

/** Your pinned messages (for the pinned bar) and the pinned/starred side panel. */
export function useChatFlaggedMessages(threadId: string) {
  const [panel, setPanel] = useState<FlaggedPanel | null>(null);
  const [pinIndex, setPinIndex] = useState(0);
  const pinned = useListCommunicationFlaggedMessagesQuery(
    threadId ? { threadId, flag: 'pinnedByUserIds' } : skipToken,
  );
  const panelList = useListCommunicationFlaggedMessagesQuery(
    threadId && panel === 'starred' ? { threadId, flag: FLAG_FOR_PANEL.starred } : skipToken,
  );
  const pinnedMessages = pinned.data ?? [];
  const activePin = pinnedMessages.length
    ? pinnedMessages[pinIndex % pinnedMessages.length]
    : undefined;

  /** Each click shows the next older pin, as in Dodo's pinned bar. */
  const nextPin = useCallback(() => setPinIndex((index) => index + 1), []);

  return {
    panel,
    setPanel,
    pinnedMessages,
    activePin,
    pinPosition: pinnedMessages.length ? (pinIndex % pinnedMessages.length) + 1 : 0,
    nextPin,
    panelMessages: panel === 'starred' ? (panelList.data ?? []) : pinnedMessages,
    isPanelLoading: panel === 'starred' ? panelList.isLoading : pinned.isLoading,
  };
}
