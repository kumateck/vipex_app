import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelDiscrepancyRow } from '../../api/parcel.api';
import { useDiscrepancyColumns } from './use-discrepancy-columns';
import type { useParcelDiscrepancies } from './use-parcel-discrepancies';

type State = ReturnType<typeof useParcelDiscrepancies>;

const getRowId = (row: ParcelDiscrepancyRow) => row.id;

/** Open discrepancies table with its search. */
export function ParcelDiscrepanciesTable({
  table,
  listQuery,
  branchNameById,
  onResolve,
  onView,
}: Pick<State, 'table' | 'listQuery' | 'branchNameById'> & {
  onResolve: (row: ParcelDiscrepancyRow) => void;
  onView: (row: ParcelDiscrepancyRow) => void;
}) {
  const columns = useDiscrepancyColumns({ branchNameById, onResolve, onView });
  const searching = Boolean(table.request.search);
  return (
    <ServerDataTable
      label="Open parcel discrepancies"
      tableId="parcel-discrepancies"
      columns={columns}
      getRowId={getRowId}
      columnToggle
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      emptyTitle={searching ? 'No discrepancies match this search' : 'No open discrepancies'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search tracking, booking, or notes',
          }}
          active={searching}
          onReset={() => table.setSearch('')}
        />
      }
      {...serverListProps(table, listQuery, 'Discrepancies could not be loaded.')}
    />
  );
}
