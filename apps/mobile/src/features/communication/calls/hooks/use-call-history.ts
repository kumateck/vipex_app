import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { listMobileUserOptions } from '@mobile/features/communication/services';
import { sessionUserId } from '@mobile/lib/session-user';
import { useAuth } from '@mobile/providers/auth-provider';
import type { CommunicationThread, MobileUserOption } from '@mobile/types/communication';
import { useCalls } from '../components/call-provider';
import { listCalls, listThreadsWithConferences } from '../services/call-api';
import type { CallSession, CallType } from '../types/call.types';
import { callContextFor } from '../utils/call-context';
import {
  callOutcome,
  matchesFilter,
  type CallHistoryFilter,
  type CallOutcome,
} from '../utils/call-history';

export type CallHistoryRow = {
  call: CallSession;
  name: string;
  incoming: boolean;
  outcome: CallOutcome;
  isGroup: boolean;
  /** Null for a conference call, which has no conversation to open. */
  thread: CommunicationThread | null;
  canCallBack: boolean;
};

/** Call history: every call you can see, named, with its outcome, a filter and search. */
export function useCallHistory() {
  const { withAuth, session } = useAuth();
  const { subscribe, startCall, inCall } = useCalls();
  const userId = sessionUserId(session.user);
  const [calls, setCalls] = useState<CallSession[]>([]);
  const [threads, setThreads] = useState<CommunicationThread[]>([]);
  const [people, setPeople] = useState<ReadonlyMap<string, MobileUserOption>>(() => new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CallHistoryFilter>('all');
  const [search, setSearch] = useState('');
  const needle = useDeferredValue(search).trim().toLowerCase();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextCalls, nextThreads, users] = await withAuth((token) =>
        Promise.all([
          listCalls(token),
          listThreadsWithConferences(token),
          listMobileUserOptions(token),
        ]),
      );
      setCalls(nextCalls);
      setThreads(nextThreads);
      setPeople(new Map(users.map((user) => [user.id, user])));
      setError(null);
    } catch (cause) {
      setError(getMobileErrorMessage(cause, '') || 'Could not load call history.');
    } finally {
      setLoading(false);
    }
  }, [withAuth]);

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(
    () =>
      subscribe((call) => {
        if (call.channelId) return;
        setCalls((prev) => [call, ...prev.filter((item) => item.id !== call.id)]);
      }),
    [subscribe],
  );

  const allRows = useMemo<CallHistoryRow[]>(() => {
    const byThread = new Map(threads.map((thread) => [thread.id, thread]));
    const now = Date.now();
    return calls
      .filter((call) => !call.channelId)
      .map((call) => {
        const thread = byThread.get(call.threadId ?? '') ?? null;
        const context = callContextFor(call, threads, people);
        const incoming = call.initiatorUserId !== userId;
        return {
          call,
          name: context.title,
          incoming,
          outcome: callOutcome(call, incoming, now),
          isGroup: context.isGroup,
          thread: thread && thread.threadType !== 'conference' ? thread : null,
          canCallBack: Boolean(thread),
        };
      })
      .sort(
        (a, b) =>
          (Date.parse(b.call.createdAt ?? '') || 0) - (Date.parse(a.call.createdAt ?? '') || 0),
      );
  }, [calls, people, threads, userId]);

  const rows = useMemo(
    () =>
      allRows.filter(
        (row) =>
          matchesFilter(filter, row.incoming, row.outcome) &&
          `${row.name} ${row.outcome}`.toLowerCase().includes(needle),
      ),
    [allRows, filter, needle],
  );

  const callBack = useCallback(
    (row: CallHistoryRow, callType: CallType) => {
      if (!row.canCallBack || !row.call.threadId) return;
      void startCall(
        { threadId: row.call.threadId, title: row.name, isGroup: row.isGroup },
        callType,
      );
    },
    [startCall],
  );

  return {
    rows,
    total: allRows.length,
    loading,
    error,
    filter,
    setFilter,
    search,
    setSearch,
    inCall,
    reload: load,
    callBack,
  };
}
