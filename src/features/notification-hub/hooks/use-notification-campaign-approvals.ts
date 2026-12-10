import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { serverListProps, useServerTable } from '@/shared/datatable';
import {
  type NotificationCampaign,
  useApproveNotificationCampaignMutation,
  useListNotificationCampaignsQuery,
  useRejectNotificationCampaignMutation,
} from '../api/notification-hub.api';

const PENDING_ONLY = { pendingOnly: true };

/** Submitted campaigns waiting for approval: approve, or reject with a required note. */
export function useNotificationCampaignApprovals() {
  const table = useServerTable({ filters: PENDING_ONLY });
  const result = useListNotificationCampaignsQuery(table.request);
  const [approveCampaign, { isLoading: isApproving }] = useApproveNotificationCampaignMutation();
  const [rejectCampaign, { isLoading: isRejecting }] = useRejectNotificationCampaignMutation();
  const [rejecting, setRejecting] = useState<NotificationCampaign | null>(null);

  const onApprove = useCallback(
    async (id: string) => {
      try {
        await approveCampaign({ id }).unwrap();
        toast.success('Campaign approved');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to approve campaign');
      }
    },
    [approveCampaign],
  );

  const onReject = useCallback(
    async (reason: string) => {
      if (!rejecting) return false;
      try {
        await rejectCampaign({ id: rejecting.id, note: reason.trim() }).unwrap();
        toast.success('Campaign rejected');
        return true;
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to reject campaign');
        return false;
      }
    },
    [rejectCampaign, rejecting],
  );

  return {
    table,
    tableProps: serverListProps(table, result, 'Campaign approvals could not be loaded.'),
    busy: isApproving || isRejecting,
    isRejecting,
    rejecting,
    setRejecting,
    onApprove,
    onReject,
  };
}
