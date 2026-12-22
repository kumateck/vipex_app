import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import { useParcelDeliveryReversal } from '../hooks/use-parcel-delivery-reversal';
import { ReverseDeliveryDialog } from '../dialogs/reverse-delivery-dialog';
import { useDeliveryReversalColumns } from './use-delivery-reversal-columns';

const getRowId = (row: ParcelSearchRow) => row.id;

export function ParcelDeliveryReversal() {
  const state = useParcelDeliveryReversal();
  const { table, setSelectedId } = state;
  const columns = useDeliveryReversalColumns(setSelectedId);
  return (
    <ListPage
      title="Reverse Delivery Confirmation"
      description="Unconfirm a parcel mistakenly marked as delivered to a receiver, or a return marked as delivered to its sender."
    >
      <ServerDataTable
        label="Delivered parcels"
        tableId="parcel-delivery-reversal"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No delivered parcels found."
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              onSubmit: table.submitSearch,
              label: 'Search parcels',
              placeholder: 'Search by tracking, booking, sender or receiver',
            }}
          />
        }
        {...serverListProps(table, state.result, 'Could not load delivered parcels.')}
      />
      <ReverseDeliveryDialog
        open={Boolean(state.selectedId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            state.setReason('');
          }
        }}
        reason={state.reason}
        onReasonChange={state.setReason}
        onConfirm={state.confirm}
        isSaving={state.isSaving}
      />
    </ListPage>
  );
}
