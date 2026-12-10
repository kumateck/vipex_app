import { skipToken } from '@reduxjs/toolkit/query';
import { useCallback } from 'react';
import type { CommunicationMessage } from '../../../api/communication.api';
import { useListCommunicationThreadReadStateQuery } from '../../../api/communication-message-actions.api';
import { readReceiptFor } from '../utils/transcript-rows';

/**
 * Read ticks for own messages from the other members' read positions. Refreshes with the
 * transcript and on a slow poll until the socket forwards `communication.thread.read`.
 */
export function useChatReadReceipts(threadId: string) {
  const { data: positions = [], refetch } = useListCommunicationThreadReadStateQuery(
    threadId ? { threadId } : skipToken,
    { pollingInterval: 20_000, skipPollingIfUnfocused: true, refetchOnFocus: true },
  );

  const readReceipt = useCallback(
    (message: CommunicationMessage) => readReceiptFor(message, positions),
    [positions],
  );

  return { readReceipt, refetchReadState: refetch };
}
