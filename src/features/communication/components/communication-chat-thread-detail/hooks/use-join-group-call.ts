import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import type {
  CommunicationCallSession,
  CommunicationMessage,
} from '../../../api/communication.api';
import { isJoinableCall, requireMicrophone, useCallWorkspaceStore } from '../../../call-workspace';

function callIdOf(message: CommunicationMessage) {
  const metadata = message.metadataJson as Record<string, unknown> | null;
  const id = metadata?.callId ?? metadata?.sessionId;
  return typeof id === 'string' ? id : null;
}

/** Group calls stay open while anyone is in them: members join from the call bubble. */
export function useJoinGroupCall(input: {
  enabled: boolean;
  threadCalls: CommunicationCallSession[];
  nowTs: number;
}) {
  const { enabled, threadCalls, nowTs } = input;
  const activeCallId = useCallWorkspaceStore((state) => state.active?.callId ?? null);
  const callById = useMemo(
    () => new Map(threadCalls.map((call) => [call.id, call])),
    [threadCalls],
  );

  const joinableCallId = useCallback(
    (message: CommunicationMessage) => {
      if (!enabled || message.messageType !== 'call') return null;
      const id = callIdOf(message);
      const call = id ? callById.get(id) : undefined;
      if (!call || call.id === activeCallId || !isJoinableCall(call, nowTs)) return null;
      return call.id;
    },
    [activeCallId, callById, enabled, nowTs],
  );

  const onJoinCall = useCallback((callId: string) => {
    if (useCallWorkspaceStore.getState().active) {
      toast.error('Leave your current call before joining another.');
      return;
    }
    requireMicrophone()
      .then(() => useCallWorkspaceStore.getState().open({ callId, autoJoin: true }))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : 'Could not join the call.'),
      );
  }, []);

  return { joinableCallId, onJoinCall };
}
