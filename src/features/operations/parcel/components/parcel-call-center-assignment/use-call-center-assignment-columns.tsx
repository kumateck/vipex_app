import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { RowActionsCell } from '@/shared/datatable';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import type { VxColumnDef } from '@/shared/datatable';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ParcelTimestampsCell } from '../parcel-timestamps';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { canEditSecondReceiver } from '@/shared/shipments/second-receiver';
import { CallCenterAssignmentPaymentCell } from './call-center-assignment-payment-cell';
import type { ParcelRow } from './call-center-assignment-types';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';

/**
 * Columns: Booking, Customer (receiver, 2nd receiver, sender), Pickup (office), Payment, Dates,
 * Parcel (details, content), Assignee, Action. Selection is the shared table's checkbox column.
 */
export function useCallCenterAssignmentColumns({
  onOpenAssignDialog,
  onEditSecondReceiver,
  canManageSecondReceiver,
}: {
  onOpenAssignDialog: (parcel: ParcelRow) => void;
  onEditSecondReceiver: (parcel: ParcelRow) => void;
  canManageSecondReceiver: boolean;
}): VxColumnDef<ParcelRow>[] {
  return [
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
    {
      accessorKey: 'receiverName',
      header: 'Customer',
      cell: ({ row }) => (
        <ParcelCustomerCell parcel={row.original} showSecondReceiver showHomeDelivery />
      ),
    },
    {
      id: 'pickupLocation',
      header: 'Pickup',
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
      accessorKey: 'callCenterAssignedToUserName',
      header: 'Assignee',
      cell: ({ row }) => (
        <>
          {row.original.callCenterAssignedToUserName ? (
            <Badge variant="outline">{row.original.callCenterAssignedToUserName}</Badge>
          ) : (
            <Badge variant="secondary">Unassigned</Badge>
          )}
        </>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) => (
        <RowActionsCell
          label="Parcel actions"
          primary={
            <Button variant="outline" size="sm" onClick={() => onOpenAssignDialog(row.original)}>
              {row.original.callCenterAssignedToUserName ? 'Reassign' : 'Assign'}
            </Button>
          }
          actions={[
            {
              label: row.original.secondReceiverName ? 'Change 2nd Receiver' : 'Add 2nd Receiver',
              hidden: !(canManageSecondReceiver && canEditSecondReceiver(row.original.status)),
              onSelect: () => onEditSecondReceiver(row.original),
            },
          ]}
        >
          <ViewParcelDetailsMenuItem parcelId={row.original.id} />
        </RowActionsCell>
      ),
    },
  ];
}
