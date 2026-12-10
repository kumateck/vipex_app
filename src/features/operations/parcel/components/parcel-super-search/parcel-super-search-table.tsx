import { ServerDataTable, pageMetaFromServer } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import type { useParcelSuperSearch } from './use-parcel-super-search';
import { useSuperSearchColumns } from './use-super-search-columns';

type ParcelSuperSearchTableProps = {
  search: ReturnType<typeof useParcelSuperSearch>;
  onViewDetails: (parcelId: string) => void;
};

const getRowId = (row: ParcelSearchRow) => row.id;

/** Super Search results (shared server table). Searches only on Enter / Search. */
export function ParcelSuperSearchTable({ search, onViewDetails }: ParcelSuperSearchTableProps) {
  const columns = useSuperSearchColumns(onViewDetails);
  const { page, pageSize, rows } = search;
  const { totalRows } = pageMetaFromServer(search.meta, { page, pageSize }, rows.length);

  return (
    <ServerDataTable
      label="Parcel search results"
      tableId="parcel-super-search"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      page={page}
      pageSize={pageSize}
      totalRows={totalRows}
      onPageChange={search.onPageChange}
      onPageSizeChange={search.onPageSizeChange}
      loading={search.loading}
      refreshing={search.refreshing}
      error={search.error}
      onRetry={search.onRetry}
      emptyTitle={
        search.shouldSearch
          ? 'No parcels match this search'
          : 'Enter a search term and click Search to see parcel records.'
      }
      toolbar={
        <FilterBar
          search={{
            value: search.searchInput,
            onChange: search.setSearchInput,
            placeholder: 'Enter sender/receiver name, telephone, booking code, or tracking code',
            onSubmit: search.submitSearch,
          }}
        />
      }
    />
  );
}
