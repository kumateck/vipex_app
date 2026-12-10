import { useMemo } from 'react';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useLocationsList } from '../hooks/use-locations-list';
import type { Location } from '../types/location.types';
import { createLocationColumns } from './location-columns';

const getRowId = (location: Location) => location.id;

export function LocationsTable() {
  const list = useLocationsList();
  const columns = useMemo(() => createLocationColumns(), []);
  const { table } = list;

  return (
    <ServerDataTable
      label="Locations"
      tableId="locations"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      columnToggle
      emptyTitle={list.filtered ? 'No locations match this search' : 'No locations yet'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search locations',
          }}
          active={list.filtered}
          onReset={() => table.setSearch('')}
        />
      }
      {...list.tableProps}
    />
  );
}
