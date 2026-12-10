import { ServerDataTable, serverListProps, useServerTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { SenderCashierParcel } from '../../api/parcel.api';
import { useSenderPaymentsColumns } from './use-sender-payments-columns';

type SenderPaymentsTableProps = {
  table: ReturnType<typeof useServerTable>;
  listQuery: Parameters<typeof serverListProps<SenderCashierParcel>>[1];
  canDeleteParcel: boolean;
  canRequestReconciliation: boolean;
  onOpenCollectPayment: (parcel: SenderCashierParcel) => void;
  onOpenDeleteParcel: (parcel: SenderCashierParcel) => void;
  onOpenReconciliationCase: (parcel: SenderCashierParcel) => void;
};

const getRowId = (row: SenderCashierParcel) => row.id;

export function SenderPaymentsTable({ table, listQuery, ...actions }: SenderPaymentsTableProps) {
  const columns = useSenderPaymentsColumns(actions);
  const searching = Boolean(table.request.search);
  const listProps = serverListProps(table, listQuery, 'Sender payments could not be loaded.');

  return (
    <ServerDataTable
      label="Sender cashier payments"
      tableId="parcel-sender-payments"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      emptyTitle={
        searching ? 'No parcels match this search' : 'No parcels are waiting for sender payment'
      }
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search by tracking, booking, sender or receiver',
            onSubmit: table.submitSearch,
          }}
          active={searching}
          onReset={() => table.setSearch('')}
        />
      }
      {...listProps}
    />
  );
}
