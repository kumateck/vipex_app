import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { serverListProps } from '@/shared/datatable';
import {
  useListNotificationProvidersQuery,
  useSetDefaultNotificationProviderMutation,
  useUpdateNotificationProviderMutation,
} from '../api/notification-hub.api';
import { useChannelStatusFilters } from './use-channel-status-filters';

/** Providers list: channel and status filters, activate or deactivate, set default. */
export function useNotificationProvidersList() {
  const filters = useChannelStatusFilters();
  const result = useListNotificationProvidersQuery(filters.table.request);
  const [updateProvider, { isLoading: isUpdating }] = useUpdateNotificationProviderMutation();
  const [setDefaultProvider, { isLoading: isSettingDefault }] =
    useSetDefaultNotificationProviderMutation();

  const onToggleActive = useCallback(
    async (id: string, isActive: boolean) => {
      try {
        await updateProvider({ id, body: { isActive: !isActive } }).unwrap();
        toast.success(`Provider ${isActive ? 'deactivated' : 'activated'}`);
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to update provider');
      }
    },
    [updateProvider],
  );

  const onSetDefault = useCallback(
    async (id: string) => {
      try {
        await setDefaultProvider({ id }).unwrap();
        toast.success('Default provider updated');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to set default provider');
      }
    },
    [setDefaultProvider],
  );

  return {
    ...filters,
    tableProps: serverListProps(filters.table, result, 'Providers could not be loaded.'),
    busy: isUpdating || isSettingDefault,
    onToggleActive,
    onSetDefault,
  };
}
