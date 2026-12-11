import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { toast } from 'sonner';
import { getErrorMessage, getResponseError } from '@/lib/TheAduseiErrorResponse';
import type { ParcelRow } from './call-center-assignment-types';
import {
  useListCallCenterAssignmentParcelsQuery,
  useListCallCenterAssignmentStaffQuery,
} from './services';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

const EMPTY_ROWS: ParcelRow[] = [];
type TableQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  sort?: Array<{ field: string; direction: 'asc' | 'desc' }>;
};

export function useCallCenterAssignmentWorkflow() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [query, setQuery] = useState<TableQuery>({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
  // undefined = All (the default tab); true = Paid; false = To Be Paid.
  const [senderPaid, setSenderPaid] = useState<boolean | undefined>(undefined);
  const [selectedParcel, setSelectedParcel] = useState<ParcelRow | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const companyId = user?.company?.id || '';
  const branchId = user?.branch?.id || '';
  const locationId = user?.location?.id ?? user?.locationId ?? null;
  const scope = { companyId, branchId, locationId };
  const skip = !companyId || !branchId;
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  const parcelsQuery = useListCallCenterAssignmentParcelsQuery(
    { ...scope, page, pageSize, search: query.search || undefined, senderPaid },
    { skip, refetchOnMountOrArgChange: true },
  );
  const { currentData: staffOptions, error: staffError } = useListCallCenterAssignmentStaffQuery(
    scope,
    { skip },
  );
  const parcelsError = parcelsQuery.error;

  useEffect(() => {
    if (parcelsError) toast.error(getErrorMessage(parcelsError, 'Failed to fetch parcels'));
  }, [parcelsError]);

  useEffect(() => {
    if (staffError) toast.error(getErrorMessage(staffError, 'Failed to fetch call center staff'));
  }, [staffError]);

  const changePaymentTab = (next: boolean | undefined) => {
    setQuery((prev) => ({ ...prev, page: 1 }));
    setSenderPaid(next);
  };
  const rows = parcelsQuery.currentData?.data ?? EMPTY_ROWS;
  const meta = parcelsQuery.currentData?.meta ?? {
    page,
    pageSize,
    totalRecords: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: page > 1,
  };

  const handleSearchSubmit = (value: string) => {
    setQuery((prev) => ({ ...prev, page: 1, search: value }));
  };

  const handleAssignParcel = async () => {
    if (!selectedParcel || !selectedStaffId) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/v1/shipments/parcels/${selectedParcel.id}/assign-call-center`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ userId: selectedStaffId }),
      });

      if (!res.ok) {
        throw await getResponseError(res, 'Failed to assign parcel');
      }

      setSelectedParcel(null);
      setSelectedStaffId('');
      await parcelsQuery.refetch();
      toast.success('Parcel assigned successfully');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to assign parcel'));
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    table: {
      query,
      setQuery,
      rows,
      meta,
      isLoading: parcelsQuery.isFetching && !parcelsQuery.currentData,
      isRefreshing: parcelsQuery.isFetching && Boolean(parcelsQuery.currentData),
      hasError: Boolean(parcelsError),
      senderPaid,
      changePaymentTab,
      refetch: parcelsQuery.refetch,
      openAssignDialog: (parcel: ParcelRow) => {
        setSelectedParcel(parcel);
        setSelectedStaffId(parcel.callCenterAssignedToUserId || '');
      },
      handleSearchSubmit,
    },
    dialog: {
      selectedParcel,
      setSelectedParcel,
      selectedStaffId,
      setSelectedStaffId,
      staffOptions: staffOptions ?? [],
      isSaving,
      handleAssignParcel,
    },
  };
}
