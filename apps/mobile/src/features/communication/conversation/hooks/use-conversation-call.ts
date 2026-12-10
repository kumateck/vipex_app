import { useCallback, useMemo } from 'react';
import { useCalls, useThreadCalls, type CallType } from '@mobile/features/communication/calls';

/**
 * Calls in one conversation: the header's voice and video buttons (off while another call is
 * running) and the conversation's live calls for the call cards.
 */
export function useConversationCall(input: { threadId: string; title: string; isGroup: boolean }) {
  const { inCall, startCall } = useCalls();
  const { threadId, title, isGroup } = input;
  const context = useMemo(() => ({ threadId, title, isGroup }), [isGroup, threadId, title]);
  const threadCalls = useThreadCalls(context);
  const start = useCallback(
    (callType: CallType) => {
      if (!context.threadId) return;
      void startCall(context, callType);
    },
    [context, startCall],
  );
  return {
    canCall: Boolean(threadId) && !inCall,
    startVoice: useCallback(() => start('audio'), [start]),
    startVideo: useCallback(() => start('video'), [start]),
    threadCalls,
  };
}
