import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  type NotificationDispatch,
  useListNotificationDispatchesQuery,
  useRetryNotificationDispatchMutation,
} from '../../../api/notification-hub.api';
import { getNotificationDispatchErrorMessage } from '../utils/notification-dispatch-error';

/** Delivery logs: channel and status filters, message details and retry of failed sends. */
export function useNotificationDispatchesList() {
  const [channel, setChannel] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [selectedDispatch, setSelectedDispatch] = useState<NotificationDispatch | null>(null);
  const filters = useMemo(
    () => ({
      channel: channel === ALL ? undefined : channel,
      status: status === ALL ? undefined : status,
    }),
    [channel, status],
  );
  const table = useServerTable({ filters });
  const result = useListNotificationDispatchesQuery(table.request);
  const [retryDispatch, { isLoading: isRetrying }] = useRetryNotificationDispatchMutation();

  const onRetry = useCallback(
    async (id: string) => {
      try {
        await retryDispatch({ id }).unwrap();
        toast.success('Dispatch retry triggered');
      } catch (error) {
        toast.error(getNotificationDispatchErrorMessage(error));
      }
    },
    [retryDispatch],
  );

  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setChannel(ALL);
    setStatus(ALL);
  }, [setSearch]);

  return {
    table,
    tableProps: serverListProps(table, result, 'Delivery logs could not be loaded.'),
    channel,
    setChannel,
    status,
    setStatus,
    filtered: table.search.trim() !== '' || channel !== ALL || status !== ALL,
    reset,
    isRetrying,
    selectedDispatch,
    onView: setSelectedDispatch,
    onRetry,
    onCloseDetails: useCallback(() => setSelectedDispatch(null), []),
  };
}
