import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  useListNotificationCampaignsQuery,
  useSendNotificationCampaignMutation,
  useSubmitNotificationCampaignMutation,
} from '../api/notification-hub.api';

/** Campaigns list: channel and status filters, submit and send actions. */
export function useNotificationCampaignsList() {
  const [channel, setChannel] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const filters = useMemo(
    () => ({
      channel: channel === ALL ? undefined : channel,
      status: status === ALL ? undefined : Number(status),
    }),
    [channel, status],
  );
  const table = useServerTable({ filters });
  const result = useListNotificationCampaignsQuery(table.request);
  const [submitCampaign, { isLoading: isSubmitting }] = useSubmitNotificationCampaignMutation();
  const [sendCampaign, { isLoading: isSending }] = useSendNotificationCampaignMutation();

  const onSubmitCampaign = useCallback(
    async (id: string) => {
      try {
        await submitCampaign({ id }).unwrap();
        toast.success('Campaign submitted for approval');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to submit campaign');
      }
    },
    [submitCampaign],
  );

  const onSendCampaign = useCallback(
    async (id: string) => {
      try {
        const sent = await sendCampaign({ id }).unwrap();
        toast.success(`Campaign sent (${sent.sentCount} sent, ${sent.failedCount} failed)`);
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to send campaign');
      }
    },
    [sendCampaign],
  );

  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setChannel(ALL);
    setStatus(ALL);
  }, [setSearch]);

  return {
    table,
    tableProps: serverListProps(table, result, 'Campaigns could not be loaded.'),
    channel,
    setChannel,
    status,
    setStatus,
    filtered: table.search.trim() !== '' || channel !== ALL || status !== ALL,
    reset,
    busy: isSubmitting || isSending,
    onSubmitCampaign,
    onSendCampaign,
  };
}
