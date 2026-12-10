import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useStartConferenceCallMutation } from '../../../api/communication.api';
import { requireMicrophone, useCallWorkspaceStore } from '../../../call-workspace';

/** Server limit on colleagues one conference call can ring. */
export const MAX_CONFERENCE_INVITEES = 12;

/** Picks colleagues and starts a one-off conference call that rings them all. */
export function useConferenceCall(onStarted: () => void) {
  const [selected, setSelected] = useState<string[]>([]);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');
  const [startConference, { isLoading }] = useStartConferenceCallMutation();
  const active = useCallWorkspaceStore((state) => state.active);
  const open = useCallWorkspaceStore((state) => state.open);

  const tooMany = selected.length > MAX_CONFERENCE_INVITEES;
  const canStart = selected.length > 0 && !tooMany && !isLoading && !active;

  const start = async () => {
    if (!canStart) return;
    try {
      await requireMicrophone();
      const call = await startConference({ userIds: selected, callType }).unwrap();
      open({ callId: call.id, autoJoin: true });
      setSelected([]);
      onStarted();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not start the call.'));
    }
  };

  return {
    selected,
    setSelected,
    callType,
    setCallType,
    tooMany,
    busyInCall: Boolean(active),
    canStart,
    starting: isLoading,
    start: () => void start(),
  };
}
