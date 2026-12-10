import { useMemo, useState } from 'react';
import { BranchType, ParcelStatus } from '@/db/schemas/enums';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { useAuthStore } from '@/stores/auth-store';
import { ALL_VALUE } from './processed-consignment-utils';

/**
 * Agency (head office only), destination and destination-location filters. Changing any filter
 * calls `onChange` so the list waits for Load Data again and the selection is cleared.
 */
export function useProcessedConsignmentFilters(onChange: () => void) {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const userBranchId = user?.branch?.id ?? null;
  const isHeadOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const [branchFilter, setBranchFilter] = useState<string>(ALL_VALUE);
  const [destinationFilter, setDestinationFilter] = useState<string>(ALL_VALUE);
  const [locationFilter, setLocationFilter] = useState<string>(ALL_VALUE);

  const appliedSourceId = isHeadOffice
    ? branchFilter !== ALL_VALUE
      ? branchFilter
      : null
    : userBranchId;
  const appliedDestinationId = destinationFilter !== ALL_VALUE ? destinationFilter : null;
  const appliedLocationId =
    appliedDestinationId && locationFilter !== ALL_VALUE ? locationFilter : null;
  const serverFilters = useMemo(
    () => ({
      companyId,
      sourceId: appliedSourceId,
      destinationId: appliedDestinationId,
      locationId: appliedLocationId,
      status: ParcelStatus.PROCESSED,
    }),
    [appliedDestinationId, appliedLocationId, appliedSourceId, companyId],
  );

  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: locationOptions = [] } = useListLocationOptionsQuery(
    { companyId, branchId: appliedDestinationId },
    { skip: !companyId || !appliedDestinationId },
  );
  const branchNameById = useMemo(
    () => new Map(branchOptions.map((branch) => [branch.id, branch.name])),
    [branchOptions],
  );
  const agencyBranchOptions = useMemo(
    () => branchOptions.filter((branch) => branch.type !== BranchType.HEADOFFICE),
    [branchOptions],
  );

  return {
    companyId,
    isHeadOffice,
    appliedSourceId,
    appliedDestinationId,
    serverFilters,
    branchNameById,
    agencyBranchOptions,
    locationOptions,
    branchFilter,
    destinationFilter,
    locationFilter,
    onBranchChange: (value: string) => {
      setBranchFilter(value);
      if (destinationFilter !== ALL_VALUE && destinationFilter === value) {
        setDestinationFilter(ALL_VALUE);
        setLocationFilter(ALL_VALUE);
      }
      onChange();
    },
    onDestinationChange: (value: string) => {
      setDestinationFilter(value);
      setLocationFilter(ALL_VALUE);
      onChange();
    },
    onLocationChange: (value: string) => {
      if (!appliedDestinationId) return;
      setLocationFilter(value);
      onChange();
    },
  };
}
