import { useCallback } from 'react';
import { toast } from 'sonner';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';
import {
  useListCommunicationPresenceQuery,
  useSetCommunicationPresenceMutation,
} from '../../../api/communication.api';

export const PRESENCE_STATUSES = ['online', 'away', 'busy', 'offline'] as const;
export type MyPresenceStatus = (typeof PRESENCE_STATUSES)[number];

export function toMyPresenceStatus(value: string | undefined): MyPresenceStatus {
  return (PRESENCE_STATUSES as readonly string[]).includes(value ?? '')
    ? (value as MyPresenceStatus)
    : 'online';
}

/** The signed-in user's chat status, saved on the server and shared with colleagues. */
export function useMyPresence() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const { data: presenceRows = [] } = useListCommunicationPresenceQuery();
  const [setPresence, { isLoading }] = useSetCommunicationPresenceMutation();
  const status = toMyPresenceStatus(presenceRows.find((row) => row.userId === userId)?.status);

  const changeStatus = useCallback(
    async (next: string) => {
      const value = toMyPresenceStatus(next);
      try {
        await setPresence({ status: value }).unwrap();
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to update your status.');
      }
    },
    [setPresence],
  );

  return { status, changeStatus, isSaving: isLoading };
}
