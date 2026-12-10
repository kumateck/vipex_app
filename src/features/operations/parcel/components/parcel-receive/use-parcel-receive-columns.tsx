import { CallSenderBadge } from '../call-sender-badge';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { useMemo } from 'react';
import type { VxColumnDef } from '@/shared/datatable';
import { toast } from 'sonner';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { formatDateTime } from '@/lib/dates';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelInternalHolderBadge } from '../parcel-internal-holder-badge';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import type { useParcelReceiveWorkflow } from './use-parcel-receive-workflow';
import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';

function formatDate(value: string | null | undefined) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return formatDateTime(date);
}

export function useParcelReceiveColumns({
  confirmReceive,
  isUpdating,
  triggerScanSuccessFeedback,
}: Pick<
  ReturnType<typeof useParcelReceiveWorkflow>,
  'confirmReceive' | 'isUpdating' | 'triggerScanSuccessFeedback'
>) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <div className="space-y-1">
            <span>{row.original.bookingCode}</span>
            <ParcelPickupOffice parcel={row.original} className="text-xs text-muted-foreground" />
            <ParcelHandoverNoteAction
              parcelId={row.original.id}
              hasHandoverNote={row.original.hasHandoverNote}
              handoverNoteCritical={row.original.handoverNoteCritical}
            />
            <CallSenderBadge callSender={row.original.callSender} />
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => `${row.parcelDetails ?? ''} ${row.parcelContent ?? ''}`,
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'customer',
        header: 'Customer',
        accessorFn: (row) =>
          [row.receiverName, row.receiverPhone, row.senderName, row.senderPhone]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => formatDate(row.original.createdAt),
      },
      {
        id: 'holder',
        header: 'Current Holder',
        cell: ({ row }) => <ParcelInternalHolderBadge holder={row.original} />,
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="outline"
                aria-label="Parcel actions"
                className="h-8 w-8"
                disabled={isUpdating}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.id} />
              <DropdownMenuItem
                onClick={async () => {
                  try {
                    await confirmReceive(row.original, 'manual');
                    triggerScanSuccessFeedback();
                  } catch (error) {
                    toast.error(
                      getApplicationErrorMessage(error, '') || 'Failed to receive parcel',
                    );
                  }
                }}
              >
                Confirm Receive
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [confirmReceive, isUpdating, triggerScanSuccessFeedback],
  );
}
