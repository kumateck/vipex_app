import { useMemo } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { ParcelDiscrepancyRow } from '../../api/parcel.api';
import { ParcelCustomerCell, ParcelRouteCell } from '../parcel-party-route-cells';
import { discrepancyTypeLabel, formatDiscrepancyDate } from './utils';

type Options = {
  branchNameById: Map<string, string>;
  onResolve: (row: ParcelDiscrepancyRow) => void;
  onView: (row: ParcelDiscrepancyRow) => void;
};

/**
 * Columns: Booking, Discrepancy (type, notes), Customer, Route, Recorded (at, by), Action.
 * Sort keys are unchanged: `bookingCode`, `type`, `customer`, `createdAt`.
 */
export function useDiscrepancyColumns({ branchNameById, onResolve, onView }: Options) {
  return useMemo<VxColumnDef<ParcelDiscrepancyRow>[]>(
    () => [
      { accessorKey: 'bookingCode', header: 'Booking' },
      {
        id: 'type',
        header: 'Discrepancy',
        accessorFn: (row) => discrepancyTypeLabel(row.discrepancyType),
        cell: ({ row, getValue }) => (
          <StackedCell
            lines={[
              { label: 'Type', value: getValue<string>(), strong: true },
              { label: 'Notes', value: row.original.notes },
            ]}
          />
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        accessorFn: (row) => [row.receiverName, row.senderName].filter(Boolean).join(' '),
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        id: 'route',
        header: 'Route',
        enableSorting: false,
        cell: ({ row }) => (
          <ParcelRouteCell
            parcel={{
              sourceName: row.original.sourceId ? branchNameById.get(row.original.sourceId) : null,
              destinationName: row.original.destinationId
                ? branchNameById.get(row.original.destinationId)
                : null,
              pickupLocationName: row.original.destinationLocationName,
            }}
          />
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Recorded',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'At', value: formatDiscrepancyDate(row.original.createdAt), strong: true },
              { label: 'By', value: row.original.createdByName },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => {
          const discrepancy = row.original;
          return (
            <div className="flex items-center justify-end gap-2">
              <Button size="sm" onClick={() => onResolve(discrepancy)}>
                Resolve
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Open discrepancy actions">
                    <EllipsisVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {discrepancy.parcelId ? (
                    <ViewParcelDetailsMenuItem
                      parcelId={discrepancy.parcelId}
                      label="View Parcel"
                    />
                  ) : null}
                  <DropdownMenuItem onClick={() => onView(discrepancy)}>
                    View detail
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [branchNameById, onResolve, onView],
  );
}
