import { ServerDataTable, pageMetaFromServer } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useShelfPickupReassignmentColumns, type useShelfPickupReassignment } from '../hooks';
import type { ShelfPickupParcel } from '../types';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

const PAGE_SIZE = DEFAULT_PAGE_SIZE;
const PAGE_SIZES = [PAGE_SIZE];
const NONE: ShelfPickupParcel[] = [];
const getRowId = (row: ShelfPickupParcel) => row.id;

export function ShelfPickupReassignmentTable({
  state,
}: {
  state: ReturnType<typeof useShelfPickupReassignment>;
}) {
  const { result, page } = state;
  const rows = result.currentData?.data ?? NONE;
  const columns = useShelfPickupReassignmentColumns(result.isFetching, state.setSelected);
  const meta = pageMetaFromServer(
    result.currentData?.meta,
    { page, pageSize: PAGE_SIZE },
    rows.length,
  );
  // A lower-bound total must still leave Next enabled while the server reports more pages.
  const seen =
    (page - 1) * PAGE_SIZE + rows.length + (result.currentData?.meta.hasNextPage ? 1 : 0);

  return (
    <ServerDataTable
      label="Assigned parcels awaiting pickup"
      tableId="parcel-shelf-pickup-reassignment"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      page={page}
      pageSize={PAGE_SIZE}
      pageSizes={PAGE_SIZES}
      totalRows={Math.max(meta.totalRows, seen)}
      onPageChange={state.setPage}
      onPageSizeChange={() => undefined}
      loading={result.isFetching && !result.currentData}
      refreshing={result.isFetching && Boolean(result.currentData)}
      error={result.isError ? 'Unable to load assigned parcels.' : null}
      onRetry={() => void result.refetch()}
      emptyTitle="No assigned parcels awaiting pickup found."
      toolbar={
        <FilterBar
          search={{
            value: state.searchInput,
            onChange: (value) => state.setSearchInput(value.slice(0, 255)),
            onSubmit: state.submitSearch,
            placeholder: 'Booking, tracking, telephone, or receiver',
            label: 'Search assigned parcels',
          }}
        />
      }
    />
  );
}
