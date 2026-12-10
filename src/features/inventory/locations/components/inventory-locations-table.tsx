import { useMemo } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { ServerDataTable, serverListProps, useServerTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import {
  useListInventoryLocationOptionsQuery,
  useListInventoryLocationsQuery,
} from '../api/inventory-locations.api';
import type { InventoryLocation } from '../types/inventory-location.types';
import { createInventoryLocationColumns } from './inventory-location-columns';

const getRowId = (row: InventoryLocation) => row.id;

/** Inventory locations: server search, paging and sorting with the company filter, as before. */
export function InventoryLocationsTable() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const filters = useMemo(() => ({ companyId }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListInventoryLocationsQuery(table.request, { skip: !companyId });
  const { data: branchesData } = useListBranchOptionsQuery({ companyId }, { skip: !companyId });
  const { data: locationOptionsData = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const branchNameById = useMemo(
    () => new Map((branchesData ?? []).map((branch) => [branch.id, branch.name] as const)),
    [branchesData],
  );
  const parentLocationNameById = useMemo(
    () => new Map(locationOptionsData.map((location) => [location.id, location.name] as const)),
    [locationOptionsData],
  );
  const columns = useMemo(
    () => createInventoryLocationColumns(branchNameById, parentLocationNameById),
    [branchNameById, parentLocationNameById],
  );
  const searching = table.search.trim() !== '';

  return (
    <ServerDataTable
      label="Inventory locations"
      tableId="inventory-locations"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      columnToggle
      emptyTitle={searching ? 'No locations match this search' : 'No locations yet'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search locations',
          }}
          active={searching}
          onReset={() => table.setSearch('')}
        />
      }
      {...serverListProps(table, result, 'Inventory locations could not be loaded.')}
    />
  );
}
