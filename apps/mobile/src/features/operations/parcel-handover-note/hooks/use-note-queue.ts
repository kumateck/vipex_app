import { useCallback, useEffect, useState } from 'react';
import { usePickupQueueRefresh } from '@mobile/lib/use-pickup-queue-refresh';
import { useAuth } from '@mobile/providers/auth-provider';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { listNoteParcels, type NoteQueue } from '../services';

export function useNoteQueue(queue: NoteQueue, allowed: boolean) {
  const { withAuth } = useAuth();
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState({
    search: '',
    page: 1,
    assignedToMe: false,
  });
  const [result, setResult] = useState<Awaited<ReturnType<typeof listNoteParcels>>>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(allowed);
  useEffect(() => {
    if (!allowed) return;
    let ignore = false;
    setLoading(true);
    setError('');
    void withAuth((token) =>
      listNoteParcels(token, queue, query.search, query.page, query.assignedToMe),
    )
      .then(
        (data) => {
          if (!ignore) setResult(data);
        },
        (failure) => {
          if (!ignore) setError(getMobileErrorMessage(failure, 'Unable to load parcels'));
        },
      )
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [allowed, query, queue, withAuth]);
  const refresh = useCallback(() => setQuery((current) => ({ ...current })), []);
  const connected = usePickupQueueRefresh(refresh, allowed && queue !== 'call-center');
  return {
    connected,
    draft,
    setDraft,
    query,
    result,
    error,
    loading,
    toggleAssignedToMe: () =>
      setQuery((current) => ({ ...current, assignedToMe: !current.assignedToMe, page: 1 })),
    search: () => setQuery((current) => ({ ...current, search: draft.trim(), page: 1 })),
    refresh,
    changePage: (page: number) => setQuery((current) => ({ ...current, page })),
  };
}
