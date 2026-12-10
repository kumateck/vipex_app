import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { serverListProps } from '@/shared/datatable';
import {
  useListNotificationTemplatesQuery,
  useUpdateNotificationTemplateMutation,
} from '../api/notification-hub.api';
import { useChannelStatusFilters } from './use-channel-status-filters';

/** Templates list: channel and status filters, activate or deactivate. */
export function useNotificationTemplatesList() {
  const filters = useChannelStatusFilters();
  const result = useListNotificationTemplatesQuery(filters.table.request);
  const [updateTemplate, { isLoading: isUpdating }] = useUpdateNotificationTemplateMutation();

  const onToggleActive = useCallback(
    async (id: string, isActive: boolean) => {
      try {
        await updateTemplate({ id, body: { isActive: !isActive } }).unwrap();
        toast.success(`Template ${isActive ? 'deactivated' : 'activated'}`);
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to update template');
      }
    },
    [updateTemplate],
  );

  return {
    ...filters,
    tableProps: serverListProps(filters.table, result, 'Templates could not be loaded.'),
    isUpdating,
    onToggleActive,
  };
}
