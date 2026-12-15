import { useCallback, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { useHasPermission } from '@/components/permissions/permission-guard';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  type SelfServiceDraft,
  useClaimSelfServiceDraftMutation,
  useListExpiredSelfServiceDraftsQuery,
  useListSelfServiceDraftsQuery,
  useReopenSelfServiceDraftMutation,
} from '../api/self-service-agent.api';

export type SelfServiceQueueTab = 'waiting' | 'expired';

/**
 * Staff queue. Every draft is listed and completed as an individual booking, including each
 * entry from a customer's multiple-receiver form. Expired bookings (last 7 days) are on their
 * own tab and can be reopened into the officer's claim.
 */
export function useSelfServiceQueue() {
  const [tab, setTab] = useState<SelfServiceQueueTab>('waiting');
  const list = useListSelfServiceDraftsQuery(undefined, { refetchOnMountOrArgChange: true });
  const expired = useListExpiredSelfServiceDraftsQuery(undefined, { skip: tab !== 'expired' });
  const [claimDraft, { isLoading: isClaiming }] = useClaimSelfServiceDraftMutation();
  const [reopenDraft, { isLoading: isReopening }] = useReopenSelfServiceDraftMutation();
  const [selectedDraft, setSelectedDraft] = useState<SelfServiceDraft | null>(null);
  const userId = useAuthStore((state) => state.user?.id);
  const canComplete = useHasPermission(PermissionKeys.CanCompleteSelfServiceBookings);
  const navigate = useNavigate();
  const onComplete = useCallback(
    async (draft: SelfServiceDraft) => {
      if (
        !canComplete ||
        isClaiming ||
        isReopening ||
        (draft.claimedBy && draft.claimedBy !== userId)
      )
        return;
      try {
        if (draft.status === SelfServiceDraftStatus.PENDING) await claimDraft(draft.id).unwrap();
        navigate(`/parcels/self-service/${draft.id}`);
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to claim this booking draft');
      }
    },
    [canComplete, claimDraft, isClaiming, isReopening, navigate, userId],
  );
  const onReopen = useCallback(
    async (draft: SelfServiceDraft) => {
      if (!canComplete || isClaiming || isReopening) return;
      try {
        await reopenDraft(draft.id).unwrap();
        navigate(`/parcels/self-service/${draft.id}`);
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to reopen this booking');
      }
    },
    [canComplete, isClaiming, isReopening, navigate, reopenDraft],
  );
  const current = tab === 'expired' ? expired : list;
  return {
    tab,
    setTab,
    drafts: current.data ?? [],
    isLoading: current.isLoading,
    error: current.error ? getErrorMessage(current.error, 'Unable to load bookings') : null,
    isClaiming: isClaiming || isReopening,
    canComplete,
    userId,
    onComplete,
    onReopen,
    selectedDraft,
    onView: setSelectedDraft,
    onClose: () => setSelectedDraft(null),
  };
}
