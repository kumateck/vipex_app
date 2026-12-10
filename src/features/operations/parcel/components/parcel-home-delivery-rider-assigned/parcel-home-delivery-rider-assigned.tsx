import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { RiderDoorstepRecord } from '../../api/parcel.api';
import { HomeDeliveryReceiptPrintController } from '../parcel-home-delivery-dispatch';
import { RiderAssignmentListPrintController } from './rider-assignment-list-print-controller';
import { useRiderAssignedColumns } from './use-rider-assigned-columns';
import { useRiderAssignedParcels, type RiderListMode } from './use-rider-assigned-parcels';
import { useRiderAssignmentListPrint } from './use-rider-assignment-list-print';
import { useRiderAssignedReceiptPrint } from './use-rider-assigned-receipt-print';

const getRowId = (row: RiderDoorstepRecord) => row.deliveryId;

/** Rider assigned parcels (ERP list template): pick a rider and a list, print it. */
export function ParcelHomeDeliveryRiderAssigned() {
  const list = useRiderAssignedParcels();
  const receiptPrint = useRiderAssignedReceiptPrint();
  const listPrint = useRiderAssignmentListPrint();
  const columns = useRiderAssignedColumns(receiptPrint.onPrint, receiptPrint.isPrinting);

  return (
    <ListPage
      title="Rider Assigned Parcels"
      description="Select a rider to view assigned parcels (current, history, or all)."
      actions={
        <Button
          variant="outline"
          disabled={
            !list.selectedRiderName ||
            !list.isReady ||
            list.rows.length === 0 ||
            list.isLoading ||
            Boolean(listPrint.payload)
          }
          onClick={() => listPrint.printList(list.selectedRiderName ?? '', list.mode, list.rows)}
        >
          Print List
        </Button>
      }
    >
      <ClientDataTable
        label="Parcels assigned to the rider"
        tableId="parcel-home-delivery-rider-assigned"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        rows={list.rows}
        initialPageSize={10}
        loading={list.isLoading && list.rows.length === 0}
        refreshing={list.isLoading && list.rows.length > 0}
        error={list.error ? "The rider's parcels could not be loaded." : null}
        onRetry={list.retry}
        emptyTitle={
          list.selectedRiderUserId ? 'No parcels in this list' : 'Select a rider to see parcels'
        }
        toolbar={
          <FilterBar filtersInDialog>
            <Select value={list.selectedRiderUserId} onValueChange={list.setSelectedRiderUserId}>
              <SelectTrigger className="w-full max-w-md" aria-label="Rider">
                <SelectValue placeholder="Select rider" />
              </SelectTrigger>
              <SelectContent>
                {list.riderOptions.map((rider) => (
                  <SelectItem key={rider.id} value={rider.id}>
                    {rider.fullname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={list.mode}
              onValueChange={(value) => list.setMode(value as RiderListMode)}
            >
              <SelectTrigger className="w-full max-w-48" aria-label="List">
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="current">Current</SelectItem>
                <SelectItem value="history">History</SelectItem>
              </SelectContent>
            </Select>
          </FilterBar>
        }
      />
      {receiptPrint.printData ? (
        <HomeDeliveryReceiptPrintController
          key={receiptPrint.printData.trackingCode}
          receipt={receiptPrint.printData}
          onComplete={receiptPrint.onComplete}
        />
      ) : null}
      {listPrint.payload ? (
        <RiderAssignmentListPrintController
          payload={listPrint.payload}
          onComplete={listPrint.onComplete}
        />
      ) : null}
    </ListPage>
  );
}
