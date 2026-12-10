import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth-store';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useCreateCommunicationCallMutation,
  useListCommunicationCallsQuery,
  useListCommunicationThreadsQuery,
  type CommunicationCallSession,
} from '../../../api/communication.api';
import { requireMicrophone, useCallWorkspaceStore } from '../../../call-workspace';
import {
  callOutcome,
  matchesFilter,
  type CallHistoryFilter,
  type CallOutcome,
} from '../communication-calls-utils';

export type CallHistoryRow = {
  call: CommunicationCallSession;
  name: string;
  incoming: boolean;
  outcome: CallOutcome;
  canRedial: boolean;
  /** False for a conference call, which has no conversation to open. */
  hasConversation: boolean;
};

export function useCallHistory() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CallHistoryFilter>('all');
  const [startingId, setStartingId] = useState<string | null>(null);
  const userId = useAuthStore((state) => state.user?.id);
  const query = useListCommunicationCallsQuery();
  const { data: threads } = useListCommunicationThreadsQuery({ include: 'conference' });
  const { data: people } = useListUserOptionsQuery();
  const [createCall] = useCreateCommunicationCallMutation();
  const active = useCallWorkspaceStore((state) => state.active);
  const open = useCallWorkspaceStore((state) => state.open);

  const allRows = useMemo<CallHistoryRow[]>(() => {
    const byThread = new Map(threads?.map((thread) => [thread.id, thread]));
    const byUser = new Map(people?.map((person) => [person.id, person.fullname]));
    const now = Date.now();
    return (query.data ?? []).map((call) => {
      const thread = byThread.get(call.threadId ?? '');
      const name =
        (thread?.directPeerUserId && byUser.get(thread.directPeerUserId)) ||
        thread?.title ||
        byUser.get(call.initiatorUserId ?? '') ||
        'Call';
      const incoming = call.initiatorUserId !== userId;
      return {
        call,
        name,
        incoming,
        outcome: callOutcome(call, incoming, now),
        canRedial: Boolean(thread && !call.channelId),
        hasConversation: Boolean(call.threadId && thread?.threadType !== 'conference'),
      };
    });
  }, [people, query.data, threads, userId]);

  const needle = search.trim().toLowerCase();
  const rows = allRows.filter(
    (row) =>
      matchesFilter(filter, row.incoming, row.outcome) &&
      `${row.name} ${row.outcome}`.toLowerCase().includes(needle),
  );

  const redial = async (call: CommunicationCallSession, callType: 'audio' | 'video') => {
    if (active || startingId || !call.threadId || call.channelId) return;
    setStartingId(call.id);
    try {
      await requireMicrophone();
      const created = await createCall({ threadId: call.threadId, callType }).unwrap();
      open({ callId: created.id, autoJoin: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not start the call.'));
    } finally {
      setStartingId(null);
    }
  };

  return {
    rows,
    total: allRows.length,
    search,
    setSearch,
    filter,
    setFilter,
    startingId,
    active,
    query,
    redial,
  };
}
