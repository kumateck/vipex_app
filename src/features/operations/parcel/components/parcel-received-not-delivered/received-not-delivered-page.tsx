import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ReceivedRangeFilter, ReceivedStatusFilter } from './received-not-delivered-filters';
import { ReceivedNotDeliveredPrint } from './received-not-delivered-print';
import { useReceivedNotDeliveredColumns } from './use-received-not-delivered-columns';
import { useReceivedNotDeliveredList } from './use-received-not-delivered-list';

const getRowId = (row: ParcelSearchRow) => row.id;

export function ParcelReceivedNotDeliveredPage() {
  const list = useReceivedNotDeliveredList();
  const { table } = list;
  const columns = useReceivedNotDeliveredColumns();
  const searching = Boolean(table.request.search);
  const filtered = searching || list.status !== undefined || Boolean(list.range?.from);
  const listProps = serverListProps(table, list.listQuery, 'Parcels could not be loaded.');

  return (
    <ListPage
      title="Received, Not Delivered"
      description="Parcels received at this branch that are not yet delivered, oldest first, with their current status."
    >
      <ServerDataTable
        label="Received, not delivered parcels"
        tableId="parcel-received-not-delivered"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={
          filtered ? 'No parcels match these filters' : 'Every received parcel has been delivered'
        }
        toolbar={
          <div className="flex flex-wrap items-start justify-between gap-2">
            <FilterBar
              filtersInDialog
              search={{
                value: table.search,
                onChange: table.setSearch,
                placeholder: 'Booking, tracking, receiver name or phone',
                onSubmit: table.submitSearch,
              }}
              active={filtered}
              onReset={() => {
                table.setSearch('');
                list.setStatus(undefined);
                list.setRange(undefined);
              }}
            >
              <ReceivedRangeFilter value={list.range} onChange={list.setRange} />
              <ReceivedStatusFilter value={list.status} onChange={list.setStatus} />
            </FilterBar>
            <ReceivedNotDeliveredPrint
              filters={list.filters}
              search={table.request.search}
              status={list.status}
              range={list.range}
              disabled={!list.listQuery.currentData?.data.length}
            />
          </div>
        }
        {...listProps}
      />
    </ListPage>
  );
}
