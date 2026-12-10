import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage, getResponseError } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';

/** Selected parcels (kept across pages) and the bulk assignment request. */
export function useCallCenterBulkAssign({
  staffId,
  onAssigned,
}: {
  staffId: string;
  onAssigned: () => void;
}) {
  const [selectedParcelIds, setSelectedParcelIds] = useState<Set<string>>(new Set());
  const [isBulkSaving, setIsBulkSaving] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const assignSelected = async () => {
    if (!staffId || selectedParcelIds.size === 0) return;
    setIsBulkSaving(true);
    try {
      const token = useAuthStore.getState().accessToken;
      const response = await fetch('/v1/shipments/parcels/bulk-assign-call-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ parcelIds: [...selectedParcelIds], userId: staffId }),
      });
      if (!response.ok) {
        throw await getResponseError(response, 'Failed to assign selected parcels');
      }
      setSelectedParcelIds(new Set());
      setBulkOpen(false);
      onAssigned();
      toast.success(`${selectedParcelIds.size} parcels assigned successfully`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to assign selected parcels'));
      throw error;
    } finally {
      setIsBulkSaving(false);
    }
  };

  return {
    selectedParcelIds,
    setSelectedParcelIds,
    isBulkSaving,
    bulkOpen,
    setBulkOpen,
    assignSelected,
  };
}
