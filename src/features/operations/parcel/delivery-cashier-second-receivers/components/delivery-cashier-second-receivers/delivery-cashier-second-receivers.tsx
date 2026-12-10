import { FilterBar } from '@/shared/layout';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import { ParcelSecondReceiverDialog } from '../../../dialogs';
import { useCashierSecondReceivers, useCashierSecondReceiverColumns } from '../../hooks';

const getRowId = (row: ParcelSearchRow) => row.id;

/** Upcoming handovers tab of the delivery cashier: add or change a second receiver (the page header describes it). */
export function DeliveryCashierSecondReceivers() {
  const { list, secondReceiver, table } = useCashierSecondReceivers();
  const columns = useCashierSecondReceiverColumns(secondReceiver);
  if (!secondReceiver.canManage) return null;
  const listProps = serverListProps(table, list, 'Could not load upcoming handovers.');
  const searching = Boolean(table.request.search);
  return (
    <>
      <ServerDataTable
        label="Upcoming handovers"
        tableId="delivery-cashier-second-receivers"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        emptyTitle={searching ? 'No upcoming handovers match this search' : 'No upcoming handovers'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              label: 'Search upcoming handovers',
              placeholder: 'Search booking, tracking, sender or receiver name/phone',
              onSubmit: table.submitSearch,
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...listProps}
      />
      <ParcelSecondReceiverDialog state={secondReceiver} />
    </>
  );
}
