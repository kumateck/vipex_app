import { CallSenderBadge } from '../call-sender-badge';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import type { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ParcelTimestampsCell } from '../parcel-timestamps';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { canEditSecondReceiver } from '@/shared/shipments/second-receiver';
import { CallCenterAssignmentPaymentCell } from './call-center-assignment-payment-cell';
import type { ParcelRow } from './call-center-assignment-types';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';

const formatPhones = (primary?: string | null, secondary?: string | null) =>
  [primary, secondary].filter(Boolean).join(' / ') || '-';

export function useCallCenterAssignmentColumns({
  onOpenAssignDialog,
  onEditSecondReceiver,
  canManageSecondReceiver,
  selectedParcelIds,
  onToggleParcel,
  rows,
  onToggleAll,
}: {
  onOpenAssignDialog: (parcel: ParcelRow) => void;
  onEditSecondReceiver: (parcel: ParcelRow) => void;
  canManageSecondReceiver: boolean;
  selectedParcelIds: Set<string>;
  onToggleParcel: (parcelId: string) => void;
  rows: ParcelRow[];
  onToggleAll: (checked: boolean) => void;
}): ColumnDef<ParcelRow>[] {
  const allSelected = rows.length > 0 && rows.every((row) => selectedParcelIds.has(row.id));
  const someSelected = rows.some((row) => selectedParcelIds.has(row.id)) && !allSelected;

  return [
    {
      id: 'select',
      header: () => (
        <Checkbox
          checked={allSelected ? true : someSelected ? 'indeterminate' : false}
          onCheckedChange={(checked) => onToggleAll(Boolean(checked))}
          aria-label="Select all parcels"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={selectedParcelIds.has(row.original.id)}
          onCheckedChange={() => onToggleParcel(row.original.id)}
          aria-label={`Select ${row.original.bookingCode}`}
        />
      ),
    },
    {
      accessorKey: 'bookingCode',
      header: 'Booking Code',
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
      accessorKey: 'senderName',
      header: 'Sender',
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">{row.original.senderName ?? '-'}</div>
          <div className="text-xs text-muted-foreground">
            {formatPhones(row.original.senderPhone, row.original.senderPhone2)}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'receiverName',
      header: 'Receiver',
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            {row.original.receiverName ?? '-'}
            <CallSenderBadge callSender={row.original.callSender} />
            {row.original.homeDeliveryRequested ? <strong>Home delivery</strong> : null}
          </div>
          <div className="text-xs text-muted-foreground">
            {formatPhones(row.original.receiverPhone, row.original.receiverPhone2)}
          </div>
          {row.original.secondReceiverName ? (
            <div className="text-xs text-muted-foreground">
              2nd: {row.original.secondReceiverName}
              {row.original.secondReceiverPhone ? ` (${row.original.secondReceiverPhone})` : ''}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: 'pickupLocation',
      header: 'Pickup Location / Office',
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
      header: 'Details',
      cell: ({ row }) => <div className="text-sm">{row.original.parcelDetails}</div>,
    },
    {
      accessorKey: 'parcelContent',
      header: 'Content',
      cell: ({ row }) => <div className="text-sm">{row.original.parcelContent || '-'}</div>,
    },
    {
      accessorKey: 'callCenterAssignedToUserName',
      header: 'Assigned To',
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
        <div className="flex flex-wrap gap-2">
          <ViewParcelDetailsButton parcelId={row.original.id} />
          <Button variant="outline" size="sm" onClick={() => onOpenAssignDialog(row.original)}>
            {row.original.callCenterAssignedToUserName ? 'Reassign' : 'Assign'}
          </Button>
          {canManageSecondReceiver && canEditSecondReceiver(row.original.status) ? (
            <Button variant="outline" size="sm" onClick={() => onEditSecondReceiver(row.original)}>
              {row.original.secondReceiverName ? 'Change 2nd Receiver' : 'Add 2nd Receiver'}
            </Button>
          ) : null}
        </div>
      ),
    },
  ];
}
