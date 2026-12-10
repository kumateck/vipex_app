import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { useListWarehouseOptionsQuery } from '@/features/warehouses';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  type ParcelSearchRow,
  useCreateParcelInternalTransferMutation,
  useLazySearchParcelsQuery,
} from '../../api/parcel.api';
import { useInternalTransferHolders } from './use-internal-transfer-holders';

const NONE: ParcelSearchRow[] = [];

/**
 * Create an internal transfer: holders and notes, a parcel search (first 20 matches, sent on
 * Enter / Search only) and the parcels picked for the transfer note.
 */
export function useInternalTransferCreate() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? '';
  const branchId = user?.branch?.id ?? '';
  const defaultLocationId = user?.location?.id ?? '';
  const canCreate = user?.permissions?.includes(PermissionKeys.CanCreateParcelInternalTransfers);
  const canRead = user?.permissions?.includes(PermissionKeys.CanReadParcelInternalTransfers);

  const holders = useInternalTransferHolders(defaultLocationId);
  const [notes, setNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedParcels, setSelectedParcels] = useState<ParcelSearchRow[]>([]);
  const [agedOnly, setAgedOnly] = useState(true);
  const [storageChargeAccruingOnly, setStorageChargeAccruingOnly] = useState(false);

  const { data: locationOptions = [] } = useListLocationOptionsQuery(
    { companyId, branchId },
    { skip: !companyId || !branchId },
  );
  const { data: warehouseOptions = [] } = useListWarehouseOptionsQuery(
    { companyId, branchId, activeOnly: true },
    { skip: !companyId || !branchId },
  );
  const [searchParcels, { data: searchResults, isFetching: isSearching }] =
    useLazySearchParcelsQuery();
  const [createTransfer, { isLoading: isCreating }] = useCreateParcelInternalTransferMutation();

  const selectedParcelIds = useMemo(
    () => new Set(selectedParcels.map((parcel) => parcel.id)),
    [selectedParcels],
  );

  const handleSearchParcels = useCallback(async () => {
    // The Search button was disabled while a search ran.
    if (isSearching) return;
    if (!companyId || !branchId) {
      toast.error('Branch context is required');
      return;
    }
    if (!searchTerm.trim() && !agedOnly && !storageChargeAccruingOnly) {
      toast.error('Enter a parcel search term or use an ageing filter');
      return;
    }
    try {
      await searchParcels({
        page: 1,
        pageSize: 20,
        search: searchTerm.trim() || undefined,
        filters: {
          companyId,
          destinationId: branchId,
          agedOnly,
          storageChargeAccruing: storageChargeAccruingOnly,
        },
      }).unwrap();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Search failed');
    }
  }, [
    agedOnly,
    branchId,
    companyId,
    isSearching,
    searchParcels,
    searchTerm,
    storageChargeAccruingOnly,
  ]);

  const handleAddParcel = useCallback((parcel: ParcelSearchRow) => {
    setSelectedParcels((current) =>
      current.some((item) => item.id === parcel.id) ? current : [...current, parcel],
    );
  }, []);
  const handleRemoveParcel = useCallback((parcelId: string) => {
    setSelectedParcels((current) => current.filter((parcel) => parcel.id !== parcelId));
  }, []);

  const handleCreateTransfer = useCallback(async () => {
    if (!branchId) {
      toast.error('Branch context is required');
      return;
    }
    if (selectedParcels.length === 0) {
      toast.error('Select at least one parcel');
      return;
    }
    try {
      await createTransfer({
        branchId,
        ...holders.toRequest(),
        notes: notes.trim() || null,
        parcelIds: selectedParcels.map((parcel) => parcel.id),
      }).unwrap();
      toast.success('Internal transfer created');
      setSelectedParcels([]);
      setNotes('');
      setSearchTerm('');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create internal transfer');
    }
  }, [branchId, createTransfer, holders, notes, selectedParcels]);

  return {
    canRead,
    canCreate: Boolean(canCreate),
    holders,
    notes,
    setNotes,
    locationOptions,
    warehouseOptions,
    isCreating,
    handleCreateTransfer,
    search: {
      term: searchTerm,
      setTerm: setSearchTerm,
      agedOnly,
      setAgedOnly,
      storageChargeAccruingOnly,
      setStorageChargeAccruingOnly,
      submit: handleSearchParcels,
      isSearching,
      rows: searchResults?.data ?? NONE,
    },
    selectedParcels,
    selectedParcelIds,
    handleAddParcel,
    handleRemoveParcel,
  };
}
