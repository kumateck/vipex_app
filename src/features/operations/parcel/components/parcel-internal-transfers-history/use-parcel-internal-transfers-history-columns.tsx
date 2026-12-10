import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ParcelInternalTransferStatus } from '@/db/schemas/enums';
import type { ParcelInternalTransferRow } from '../../api/parcel.api';
import { holderSummary, transferStatusLabel } from './parcel-internal-transfers-history-utils';

type UseParcelInternalTransfersHistoryColumnsOptions = {
  canCancel: boolean;
  onViewTransfer: (transferId: string) => void;
  onCancelTransfer: (transferId: string) => void;
};

/** Columns: Reference, Route (From, To), Status, Parcels, Transferred (At, By), Action. */
export function useParcelInternalTransfersHistoryColumns({
  canCancel,
  onViewTransfer,
  onCancelTransfer,
}: UseParcelInternalTransfersHistoryColumnsOptions) {
  return useMemo<VxColumnDef<ParcelInternalTransferRow>[]>(
    () => [
      { accessorKey: 'referenceNo', header: 'Reference' },
      {
        id: 'route',
        header: 'Route',
        accessorFn: (row) => `${holderSummary(row, 'source')} ${holderSummary(row, 'destination')}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'From', value: holderSummary(row.original, 'source'), strong: true },
              { label: 'To', value: holderSummary(row.original, 'destination'), strong: true },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => transferStatusLabel(row.status),
      },
      { accessorKey: 'itemCount', header: 'Parcels' },
      {
        accessorKey: 'transferredAt',
        header: 'Transferred',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'At', value: row.original.transferredAt, strong: true },
              { label: 'By', value: row.original.transferredByName },
            ]}
          />
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                aria-label="Transfer actions"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onViewTransfer(row.original.id)}>
                View
              </DropdownMenuItem>
              {canCancel && row.original.status === ParcelInternalTransferStatus.PENDING ? (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onCancelTransfer(row.original.id)}
                >
                  Cancel
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [canCancel, onCancelTransfer, onViewTransfer],
  );
}
