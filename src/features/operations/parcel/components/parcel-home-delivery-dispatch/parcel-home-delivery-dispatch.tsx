import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { SelectionActions, ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useQueryTablePaging } from '../parcel-query-table';
import { useHomeDeliveryDispatch } from './hooks';
import { useHomeDeliveryDispatchColumns } from './use-home-delivery-dispatch-columns';
import { HomeDeliveryReceiptPrintController } from './home-delivery-receipt-print-controller';
import { SendReceiptDialog, useDigitalReceiptsModule } from '@/features/digital-receipts';

const getRowId = (row: ParcelSearchRow) => row.id;

/** Home delivery dispatch (ERP list template): select parcels and dispatch them to a rider. */
export function ParcelHomeDeliveryDispatch() {
  const state = useHomeDeliveryDispatch();
  const { query, listQuery, selectedIds, setSelectedIds, printData } = state;
  const { isDigitalReceiptsEnabled } = useDigitalReceiptsModule();
  const [sendReceiptFor, setSendReceiptFor] = useState<ParcelSearchRow | null>(null);
  const closeSendReceipt = useCallback(() => setSendReceiptFor(null), []);
  const columns = useHomeDeliveryDispatchColumns({
    ...state,
    onSendReceipt: isDigitalReceiptsEnabled ? setSendReceiptFor : undefined,
  });
  const rows = listQuery.data?.data ?? [];
  const paging = useQueryTablePaging({
    query,
    meta: listQuery.data?.meta,
    rowCount: rows.length,
    onRequestChange: state.onRequestChange,
  });
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  return (
    <ListPage
      title="Home Delivery Dispatch"
      description="Load address-collected parcels, then dispatch them to a rider by area. Rider returns are reprocessed on the Rider Returns page."
    >
      <ServerDataTable
        label="Parcels ready for home delivery dispatch"
        tableId="parcel-home-delivery-dispatch"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        rows={rows}
        {...paging}
        selection={{ selected, onChange: (next) => setSelectedIds([...next]) }}
        bulkActions={
          <SelectionActions
            count={selectedIds.length}
            noun="parcel"
            busy={state.isDispatching}
            onClear={() => setSelectedIds([])}
          >
            <Select value={state.riderUserId} onValueChange={state.setRiderUserId}>
              <SelectTrigger className="h-control-sm w-60" aria-label="Rider">
                <SelectValue placeholder="Select rider" />
              </SelectTrigger>
              <SelectContent>
                {state.riderOptions.map((rider) => (
                  <SelectItem key={rider.id} value={rider.id}>
                    {rider.fullname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" onClick={state.onDispatch} disabled={state.isDispatching}>
              {state.isDispatching ? 'Dispatching…' : `Dispatch ${selectedIds.length} to rider`}
            </Button>
          </SelectionActions>
        }
        loading={listQuery.isLoading}
        refreshing={listQuery.isFetching && !listQuery.isLoading}
        error={listQuery.error ? 'Parcels for dispatch could not be loaded.' : null}
        onRetry={() => void listQuery.refetch()}
        emptyTitle={query.search ? 'No parcels match this search' : 'No parcels ready for dispatch'}
        toolbar={
          <FilterBar
            search={{
              value: state.searchInput,
              onChange: state.setSearchInput,
              placeholder: 'Search by tracking, booking, receiver or area',
              onSubmit: state.onSearch,
            }}
          />
        }
      />
      {printData ? (
        <HomeDeliveryReceiptPrintController
          key={printData.trackingCode}
          receipt={printData}
          onComplete={state.onPrintComplete}
        />
      ) : null}
      {sendReceiptFor ? (
        <SendReceiptDialog
          parcelId={sendReceiptFor.id}
          bookingCode={sendReceiptFor.bookingCode}
          initialKind="home_delivery"
          onClose={closeSendReceipt}
        />
      ) : null}
    </ListPage>
  );
}
