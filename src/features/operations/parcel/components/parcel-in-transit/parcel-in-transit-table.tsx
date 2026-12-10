import { ServerDataTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useParcelTransitColumns } from './use-parcel-transit-columns';
import type { useParcelTransitWorkflow } from './use-parcel-transit-workflow';
import { useQueryTablePaging } from '../parcel-query-table';

const getRowId = (row: ParcelSearchRow) => row.id;

/** In-transit parcels table; the search is sent on Enter / Search only (heavy-read pool). */
export function ParcelInTransitTable({
  workflow,
}: {
  workflow: ReturnType<typeof useParcelTransitWorkflow>;
}) {
  const columns = useParcelTransitColumns(workflow);
  const { view, rows, isLoading, isFetching, error, refetch, query } = workflow;
  const paging = useQueryTablePaging({
    query,
    meta: workflow.data?.meta,
    rowCount: rows.length,
    onRequestChange: workflow.handleRequestChange,
  });
  const searching = Boolean(query.search);
  return (
    <ServerDataTable
      label={view === 'incoming' ? 'Incoming parcels in transit' : 'Outgoing parcels in transit'}
      tableId={`parcel-in-transit-${view}`}
      columns={columns}
      getRowId={getRowId}
      columnToggle
      rows={rows}
      {...paging}
      loading={isLoading}
      refreshing={isFetching && !isLoading}
      error={error ? 'Parcels in transit could not be loaded.' : null}
      onRetry={() => void refetch()}
      emptyTitle={searching ? 'No parcels in transit match this search' : 'No parcels in transit'}
      toolbar={
        <FilterBar
          search={{
            value: workflow.searchInput,
            onChange: workflow.setSearchInput,
            placeholder: 'Search by tracking, booking, sender or receiver',
            onSubmit: () => workflow.handleSearchSubmit(),
          }}
          active={searching || workflow.searchInput !== ''}
          onReset={() => {
            workflow.batchArrival.clearSelection();
            workflow.setSearchInput('');
            workflow.setQuery((prev) => ({
              ...prev,
              page: 1,
              search: undefined,
              filters: workflow.serverFilters,
            }));
          }}
        />
      }
    />
  );
}
