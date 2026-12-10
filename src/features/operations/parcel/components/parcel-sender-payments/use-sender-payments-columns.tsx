import { useMemo } from 'react';
import type { VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import type { SenderCashierParcel } from '../../api/parcel.api';
import { CallSenderBadge } from '../call-sender-badge';
import { ParcelCustomerCell, ParcelRouteCell } from '../parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { formatCurrency, formatSenderParcelDate, getPaymentType, getSenderDuePsw } from './utils';

type Input = {
  canDeleteParcel: boolean;
  canRequestReconciliation: boolean;
  onOpenCollectPayment: (parcel: SenderCashierParcel) => void;
  onOpenDeleteParcel: (parcel: SenderCashierParcel) => void;
  onOpenReconciliationCase: (parcel: SenderCashierParcel) => void;
};

/** Booking | Customer | Charge | Created At | Route | Action. Sort ids are sent to the server. */
export function useSenderPaymentsColumns({
  canDeleteParcel,
  canRequestReconciliation,
  onOpenCollectPayment,
  onOpenDeleteParcel,
  onOpenReconciliationCase,
}: Input) {
  return useMemo<VxColumnDef<SenderCashierParcel>[]>(
    () => [
      {
        accessorKey: 'bookingCode',
        header: 'Booking',
        cell: ({ row }) => {
          const paymentType = getPaymentType(row.original);
          return (
            <div className="inline-flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${paymentType.dotClassName}`} />
              <span>{row.original.bookingCode}</span>
              <CallSenderBadge callSender={row.original.callSender} />
              <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
            </div>
          );
        },
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        id: 'charge',
        header: 'Charge',
        accessorFn: (row) => formatCurrency(row.chargePsw),
      },
      {
        id: 'createdAt',
        header: 'Created At',
        accessorFn: (row) => formatSenderParcelDate(row.createdAt),
      },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => (
          <ParcelRouteCell
            parcel={{
              ...row.original,
              destinationName: row.original.destinationName ?? row.original.destinationId,
              pickupLocationName:
                row.original.pickupLocationName ??
                (row.original.receivingOfficeName ? null : row.original.pickupLocationId),
            }}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Payment actions"
                size="icon"
                variant="outline"
                className="h-8 w-8"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.id} />
              <DropdownMenuItem onClick={() => onOpenCollectPayment(row.original)}>
                {getSenderDuePsw(row.original) > 0 ? 'Collect Payment' : 'Print Receipts'}
              </DropdownMenuItem>
              {canDeleteParcel ? (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onOpenDeleteParcel(row.original)}
                >
                  Delete Parcel
                </DropdownMenuItem>
              ) : null}
              {canRequestReconciliation ? (
                <DropdownMenuItem onClick={() => onOpenReconciliationCase(row.original)}>
                  Open Reconciliation Case
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [
      canDeleteParcel,
      canRequestReconciliation,
      onOpenCollectPayment,
      onOpenDeleteParcel,
      onOpenReconciliationCase,
    ],
  );
}
