import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/dates';
import type { PreviousConsignmentRow } from '../../../api/parcel.api';

/** Consignment | Route (source, destination) | Consignment Date | Parcels | Print Status | Action. */
export function usePreviousConsignmentColumns(
  printingId: string | null,
  printConsignment: (id: string) => Promise<void> | void,
) {
  return useMemo<VxColumnDef<PreviousConsignmentRow>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Consignment',
        cell: ({ row }) => <span className="font-medium">{row.original.code}</span>,
      },
      {
        id: 'route',
        header: 'Route',
        accessorFn: (row) => row.sourceName,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Source', value: row.original.sourceName, strong: true },
              { label: 'Destination', value: row.original.destinationName, strong: true },
            ]}
          />
        ),
      },
      {
        accessorKey: 'consignmentDate',
        header: 'Consignment Date',
        cell: ({ row }) => formatDate(row.original.consignmentDate),
      },
      { accessorKey: 'itemCount', header: 'Parcels' },
      {
        id: 'availability',
        header: 'Print Status',
        enableSorting: false,
        cell: () => <Badge variant="outline">Available to reprint</Badge>,
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            size="sm"
            onClick={() => void printConsignment(row.original.id)}
            disabled={printingId !== null}
          >
            {printingId === row.original.id ? 'Preparing…' : 'Reprint'}
          </Button>
        ),
      },
    ],
    [printConsignment, printingId],
  );
}
