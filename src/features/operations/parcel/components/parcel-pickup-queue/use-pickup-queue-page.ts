import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useGetBranchOperationsSettingsQuery } from '@/features/branches/api/branches.api';
import { OFFICE_PICKUP_STATUSES } from '@/shared/shipments/office-pickup';
import { useAuthStore } from '@/stores/auth-store';
import {
  type ParcelSearchRow,
  useCreatePickupQueueMutation,
  useGetParcelDetailsQuery,
  useLazySearchParcelsQuery,
} from '../../api/parcel.api';

const NONE: ParcelSearchRow[] = [];

/**
 * Pickup queue at the gate: one parcel search (first 20 matches) sent on Enter / Search only,
 * nothing preloaded, then the queue ticket for the chosen parcel.
 */
export function usePickupQueuePage() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;
  const { data: currentBranch } = useGetBranchOperationsSettingsQuery(branchId ?? '', {
    skip: !branchId,
  });
  const isPickupQueueEnabled = currentBranch?.usePickupQueue ?? false;

  const [searchInput, setSearchInput] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedParcel, setSelectedParcel] = useState<ParcelSearchRow | null>(null);
  const [sendSms, setSendSms] = useState(true);

  const [createPickupQueue, { isLoading: isCreatingQueue }] = useCreatePickupQueueMutation();
  const [searchParcels, { data: searchResults, isLoading: isSearching }] =
    useLazySearchParcelsQuery();
  const rows = searchResults?.data ?? NONE;
  const { data: parcelDetails, refetch: refetchParcelDetails } = useGetParcelDetailsQuery(
    selectedParcel?.id ?? '',
    { skip: !selectedParcel?.id },
  );

  const handleSearchSubmit = useCallback(async () => {
    // The Search button was disabled until the branch turns on the pickup queue.
    if (!isPickupQueueEnabled) return;
    const term = searchInput.trim();
    if (!term) {
      toast.error('Enter telephone, booking code, tracking code, or name');
      return;
    }
    if (!companyId || !branchId) return;

    setHasSearched(true);
    try {
      await searchParcels({
        page: 1,
        pageSize: 20,
        search: term,
        filters: {
          companyId,
          destinationId: branchId,
          statuses: OFFICE_PICKUP_STATUSES,
          pickupQueueTodayOnly: true,
        },
      }).unwrap();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Search failed');
    }
  }, [branchId, companyId, isPickupQueueEnabled, searchInput, searchParcels]);

  const handleGenerateQueueTicket = useCallback(async () => {
    if (!selectedParcel) return;
    const queue = await createPickupQueue({ parcelId: selectedParcel.id, sendSms }).unwrap();
    await refetchParcelDetails();
    toast.success(
      sendSms
        ? `Queue number ${queue.queueCode} generated. ${queue.smsSent ? 'SMS sent to receiver.' : 'SMS could not be sent.'}`
        : `Queue number ${queue.queueCode} generated`,
    );
  }, [createPickupQueue, refetchParcelDetails, selectedParcel, sendSms]);

  return {
    isPickupQueueEnabled,
    search: { value: searchInput, setValue: setSearchInput, submit: handleSearchSubmit },
    list: { rows, hasSearched, isSearching },
    ticket: {
      selectedParcel,
      setSelectedParcel,
      parcelDetails,
      refetchParcelDetails,
      sendSms,
      setSendSms,
      isCreatingQueue,
      handleGenerateQueueTicket,
    },
  };
}
