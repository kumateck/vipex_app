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
import type { ParcelInternalTransferRow } from '../../api/parcel.api';
import { transferFrom, transferTo } from './parcel-internal-transfer-utils';

type UseParcelInternalTransferColumnsOptions = {
  onSelectTransfer: (transferId: string) => void;
};

/**
 * Columns: Reference, Route (From, To), Parcels, Transferred (At, By), Action.
 * Route keeps the `from` sort key and Transferred keeps `transferredAt`.
 */
export function useParcelInternalTransferColumns({
  onSelectTransfer,
}: UseParcelInternalTransferColumnsOptions) {
  return useMemo<VxColumnDef<ParcelInternalTransferRow>[]>(
    () => [
      { accessorKey: 'referenceNo', header: 'Reference' },
      {
        id: 'from',
        header: 'Route',
        accessorFn: transferFrom,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'From', value: transferFrom(row.original), strong: true },
              { label: 'To', value: transferTo(row.original), strong: true },
            ]}
          />
        ),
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
        id: 'select',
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
              <DropdownMenuItem onClick={() => onSelectTransfer(row.original.id)}>
                View
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onSelectTransfer],
  );
}
