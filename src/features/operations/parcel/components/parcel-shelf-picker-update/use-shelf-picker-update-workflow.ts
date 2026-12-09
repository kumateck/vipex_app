import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { shelfPickupReassignmentLink } from '../parcel-shelf-pickup-reassignment';
import { toast } from 'sonner';
import { getErrorMessage, getResponseError } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { ParcelRow } from './shelf-picker-update-types';
import { useLivePickupQueue } from '../../hooks/use-live-pickup-queue';
import { useParcelSecondReceiver } from '../../hooks/use-parcel-second-receiver';
import { useParcelDetailsViewer } from '@/features/operations/parcel-details';
import { useListShelfPickerStaffQuery } from './services';
import { useShelfPickerEdit, useShelfPickerTable } from './hooks';

export function useShelfPickerUpdateWorkflow() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const hasAccessToken = useAuthStore((state) => Boolean(state.accessToken));
  const [openMenuParcelId, setOpenMenuParcelId] = useState<string | null>(null);
  const [selectedParcel, setSelectedParcel] = useState<ParcelRow | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isRequestingDelivery, setIsRequestingDelivery] = useState(false);

  const companyId = user?.company?.id || '';
  const branchId = user?.branch?.id || '';
  const userId = user?.id || '';
  const enabled = Boolean(companyId && branchId && userId && hasAccessToken);
  const canRequestDelivery = (user?.permissions ?? []).includes(
    PermissionKeys.CanUpdateParcelShelfPicker,
  );
  const { currentData: staffOptions = [] } = useListShelfPickerStaffQuery(
    { companyId, branchId, userId },
    { skip: !enabled },
  );
  const { refresh, isPickupQueueEnabled, isSearching, ...table } = useShelfPickerTable(
    { companyId, branchId, userId },
    enabled,
  );
  const edit = useShelfPickerEdit(refresh);
  const secondReceiver = useParcelSecondReceiver(refresh);
  const isViewingDetails = useParcelDetailsViewer((state) => Boolean(state.parcelId));
  const isMenuOpen = Boolean(
    openMenuParcelId && table.rows.some(({ id }) => id === openMenuParcelId),
  );

  useLivePickupQueue(
    refresh,
    enabled,
    isMenuOpen ||
      isViewingDetails ||
      Boolean(selectedParcel || edit.editingParcel || secondReceiver.parcel) ||
      isRequestingDelivery,
    !isSearching,
  );

  const onMenuOpenChange = useCallback((parcelId: string, open: boolean) => {
    setOpenMenuParcelId((current) => (open ? parcelId : current === parcelId ? null : current));
  }, []);

  const handleRequestDelivery = useCallback(
    async (parcel: ParcelRow) => {
      const { accessToken } = useAuthStore.getState();
      if (!accessToken || !isOfficePickupStatus(parcel.status) || isRequestingDelivery) return;
      setIsRequestingDelivery(true);
      try {
        const response = await fetch(
          `/v1/shipments/parcels/${parcel.id}/shelf-picker/request-delivery`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        if (!response.ok) {
          throw await getResponseError(response, 'Failed to request home delivery');
        }
        toast.success('Parcel moved to Home Delivery Requested');
        await refresh();
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to request home delivery'));
      } finally {
        setIsRequestingDelivery(false);
      }
    },
    [refresh, isRequestingDelivery],
  );

  const handleUpdateShelfPicker = async () => {
    const { accessToken } = useAuthStore.getState();
    if (!accessToken || !selectedParcel || !selectedStaffId || isSaving) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/v1/shipments/parcels/${selectedParcel.id}/update-shelf-picker`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          userId: selectedStaffId,
          expectedPickerStaffId: selectedParcel.pickerStaffId,
        }),
      });

      if (!res.ok) {
        throw await getResponseError(res, 'Failed to update shelf picker');
      }

      setSelectedParcel(null);
      setSelectedStaffId('');
      toast.success('Shelf picker assignment updated');
      await refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const openUpdateDialog = useCallback(
    (parcel: ParcelRow) => {
      if (!canRequestDelivery) return;
      if (parcel.pickerStaffId) {
        navigate(shelfPickupReassignmentLink(parcel.bookingCode));
        return;
      }
      setSelectedParcel(parcel);
      setSelectedStaffId('');
    },
    [canRequestDelivery, navigate],
  );

  return {
    context: {
      companyId,
      branchId,
      userId,
      isPickupQueueEnabled,
    },
    table: {
      ...table,
      onMenuOpenChange,
      openUpdateDialog,
      handleRequestDelivery,
      isRequestingDelivery,
      canRequestDelivery,
    },
    dialog: {
      selectedParcel,
      setSelectedParcel,
      selectedStaffId,
      setSelectedStaffId,
      staffOptions,
      isSaving,
      handleUpdateShelfPicker,
    },
    edit,
    secondReceiver,
  };
}
