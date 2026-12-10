import { useMemo } from 'react';
import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ParcelStatus } from '@/db/schemas/enums';
import { ParcelTimestampsCell } from '../parcel-timestamps';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { canEditSecondReceiver } from '@/shared/shipments/second-receiver';
import { CallCenterAssignmentPaymentCell } from '../parcel-call-center-assignment/call-center-assignment-payment-cell';
import type { ParcelRow } from './shelf-picker-update-types';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';

const queueNumberColumn: VxColumnDef<ParcelRow> = {
  id: 'pickupQueueNumber',
  header: 'Queue Number',
  enableSorting: false,
  accessorFn: (parcel) => parcel.pickupQueueNumber ?? '—',
};

const getStatusLabel = (status: number) => {
  switch (status) {
    case ParcelStatus.CREATED:
      return 'Created';
    case ParcelStatus.AWAITING_PICKUP:
      return 'Awaiting Pickup';
    default:
      return 'Unknown';
  }
};

const getStatusVariant = (status: number) => {
  switch (status) {
    case ParcelStatus.CREATED:
      return 'outline';
    case ParcelStatus.AWAITING_PICKUP:
      return 'secondary';
    default:
      return 'default';
  }
};

export function useShelfPickerUpdateColumns({
  isPickupQueueEnabled,
  onOpenUpdateDialog,
  onEdit,
  onEditSecondReceiver,
  canManageSecondReceiver,
  onRequestDelivery,
  onMenuOpenChange,
  isRequestingDelivery,
  canRequestDelivery,
}: {
  isPickupQueueEnabled: boolean;
  onOpenUpdateDialog: (parcel: ParcelRow) => void;
  onEdit: (parcel: ParcelRow) => void;
  onEditSecondReceiver: (parcel: ParcelRow) => void;
  canManageSecondReceiver: boolean;
  onRequestDelivery: (parcel: ParcelRow) => Promise<void>;
  onMenuOpenChange: (parcelId: string, open: boolean) => void;
  isRequestingDelivery: boolean;
  canRequestDelivery: boolean;
}): VxColumnDef<ParcelRow>[] {
  return useMemo<VxColumnDef<ParcelRow>[]>(
    () => [
      {
        accessorKey: 'bookingCode',
        header: 'Booking',
        cell: ({ row }) => (
          <div className="space-y-1">
            <div className="font-mono font-medium">{row.original.bookingCode}</div>
            <ParcelHandoverNoteAction
              parcelId={row.original.id}
              hasHandoverNote={row.original.hasHandoverNote}
              handoverNoteCritical={row.original.handoverNoteCritical}
            />
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
      ...(isPickupQueueEnabled ? [queueNumberColumn] : []),
      {
        accessorKey: 'receiverName',
        header: 'Customer',
        cell: ({ row }) => (
          <ParcelCustomerCell
            parcel={row.original}
            showSender={false}
            showSecondReceiver
            showHomeDelivery
          />
        ),
      },
      {
        accessorKey: 'receivedAt',
        header: 'Dates',
        cell: ({ row }) => (
          <ParcelTimestampsCell
            createdAt={row.original.createdAt}
            receivedAt={row.original.receivedAt}
          />
        ),
      },
      {
        accessorKey: 'parcelDetails',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'pickupLocation',
        header: 'Office',
        cell: ({ row }) => (
          <ParcelPickupOffice parcel={row.original} showLabel={false} fallback="-" />
        ),
      },
      {
        id: 'payment',
        header: 'Payment',
        cell: ({ row }) => <CallCenterAssignmentPaymentCell parcel={row.original} />,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Status',
                value: (
                  <Badge variant={getStatusVariant(row.original.status)}>
                    {getStatusLabel(row.original.status)}
                  </Badge>
                ),
              },
              {
                label: 'Shelf picker',
                value: (
                  <Badge variant={row.original.pickerStaffName ? 'outline' : 'secondary'}>
                    {row.original.pickerStaffName || 'Not Assigned'}
                  </Badge>
                ),
              },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => (
          <DropdownMenu onOpenChange={(open) => onMenuOpenChange(row.original.id, open)}>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Parcel actions"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                disabled={isRequestingDelivery}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.id} />
              {canRequestDelivery ? (
                <DropdownMenuItem onClick={() => onOpenUpdateDialog(row.original)}>
                  {row.original.pickerStaffId ? 'Reassign Shelf Pickup' : 'Assign Shelf Picker'}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onClick={() => onEdit(row.original)}>Edit</DropdownMenuItem>
              {canManageSecondReceiver && canEditSecondReceiver(row.original.status) ? (
                <DropdownMenuItem onClick={() => onEditSecondReceiver(row.original)}>
                  {row.original.secondReceiverName
                    ? 'Change Second Receiver'
                    : 'Add Second Receiver'}
                </DropdownMenuItem>
              ) : null}
              {canRequestDelivery && row.original.status === ParcelStatus.AWAITING_PICKUP ? (
                <DropdownMenuItem onClick={() => void onRequestDelivery(row.original)}>
                  Request Delivery
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [
      isPickupQueueEnabled,
      onOpenUpdateDialog,
      onEdit,
      onEditSecondReceiver,
      canManageSecondReceiver,
      onRequestDelivery,
      onMenuOpenChange,
      isRequestingDelivery,
      canRequestDelivery,
    ],
  );
}
