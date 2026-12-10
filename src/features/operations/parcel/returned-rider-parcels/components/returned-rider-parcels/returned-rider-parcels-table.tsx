import { useMemo } from 'react';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import type { ReturnedRiderParcelsTableProps } from '../../types';
import { ReturnedRiderParcelsBulkBar } from './returned-rider-parcels-bulk-bar';
import { ReturnedRiderSelect } from './returned-rider-select';
import { useReturnedRiderColumns } from './use-returned-rider-columns';

const getRowId = (row: ParcelSearchRow) => row.id;

/** Rider-returned parcels: submit search, redispatch rider, bulk redispatch and row actions. */
export function ReturnedRiderParcelsTable({ list }: ReturnedRiderParcelsTableProps) {
  const { table, selectedParcelIds, setSelectedParcelIds } = list;
  const rowsLocked = list.busyParcelId !== null || list.isBulkRedispatching;
  const columns = useReturnedRiderColumns({
    riderUserId: list.riderUserId,
    rowsLocked,
    onReprocess: list.reprocess,
  });
  const selected = useMemo(() => new Set(selectedParcelIds), [selectedParcelIds]);
  return (
    <ServerDataTable
      label="Rider returns"
      tableId="rider-returns"
      columns={columns}
      getRowId={getRowId}
      columnToggle
      emptyTitle="No rider-returned parcels found."
      selection={{
        selected,
        onChange: (next) => setSelectedParcelIds([...next]),
        isSelectable: () => !rowsLocked,
      }}
      bulkActions={
        <ReturnedRiderParcelsBulkBar
          count={selectedParcelIds.length}
          riderUserId={list.riderUserId}
          riders={list.riders}
          onRiderChange={list.setRiderUserId}
          isBusy={list.isBulkRedispatching}
          onBulkRedispatch={list.bulkRedispatch}
          onClear={list.clearSelection}
        />
      }
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            onSubmit: table.submitSearch,
            label: 'Search rider returns',
            placeholder: 'Search tracking, booking, sender or receiver',
          }}
        >
          <ReturnedRiderSelect
            id="rider-returns-rider"
            riders={list.riders}
            value={list.riderUserId}
            onChange={list.setRiderUserId}
          />
        </FilterBar>
      }
      {...serverListProps(table, list.list, 'Could not load rider returns.')}
    />
  );
}
