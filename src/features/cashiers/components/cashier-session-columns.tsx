import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDateTime } from '@/lib/dates';
import type { CashierSession } from '../types/cashier.types';

const cedis = (psw: number) => (psw / 100).toFixed(2);

/** Cashier | Status | Period (Started, Ended) | Amounts (Opening, Closing, Current) | Action. */
export function createCashierSessionColumns(
  onClose: (sessionId: string) => void,
): VxColumnDef<CashierSession>[] {
  return [
    {
      accessorFn: (row) => row.cashierName ?? 'Unknown cashier',
      id: 'cashier',
      header: 'Cashier',
    },
    { accessorKey: 'status', header: 'Status' },
    {
      // Keeps the sort key of its first line (start time), as before grouping.
      accessorFn: (row) => formatDateTime(row.scheduledStartTime),
      id: 'scheduledStartTimeLabel',
      header: 'Period',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            {
              label: 'Started',
              value: formatDateTime(row.original.scheduledStartTime),
              strong: true,
            },
            {
              label: 'Ended',
              value: row.original.actualEndTime ? formatDateTime(row.original.actualEndTime) : '-',
            },
          ]}
        />
      ),
    },
    {
      accessorFn: (row) => cedis(row.openingBalancePsw),
      id: 'openingBalance',
      header: 'Amounts',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Opening', value: cedis(row.original.openingBalancePsw) },
            {
              label: 'Closing',
              value:
                row.original.closingBalancePsw != null
                  ? cedis(row.original.closingBalancePsw)
                  : '-',
            },
            { label: 'Current', value: cedis(row.original.currentBalancePsw), strong: true },
          ]}
        />
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      size: 70,
      cell: ({ row }) =>
        row.original.status === 'ACTIVE' ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                aria-label="Session actions"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onClose(row.original.id)}>
                End session
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null,
    },
  ];
}
