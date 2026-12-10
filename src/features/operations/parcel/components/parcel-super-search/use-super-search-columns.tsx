import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelContentCell, ParcelRouteCell } from '../parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { PARCEL_STATUS_LABELS } from './constants';
import { ParcelSuperSearchCustomersCell } from './parcel-super-search-customers-cell';
import { ParcelSuperSearchPaymentCell } from './parcel-super-search-payment-cell';
import { formatParcelDate, resolveParcelDeliveredAt, resolveParcelRider } from './utils';

/** Reference | Dates | Customer | Parcel | Payment | Route | Status | Action (light rows only). */
export function useSuperSearchColumns(onViewDetails: (parcelId: string) => void) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'reference',
        header: 'Reference',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Booking', value: row.original.bookingCode, strong: true },
              { label: 'Consignment', value: row.original.consignmentCode },
            ]}
            footer={
              <ParcelHandoverNoteAction
                parcelId={row.original.id}
                hasHandoverNote={row.original.hasHandoverNote}
                handoverNoteCritical={row.original.handoverNoteCritical}
              />
            }
          />
        ),
      },
      {
        id: 'dates',
        header: 'Dates',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Sent',
                value: formatParcelDate(
                  row.original.consignmentCreatedAt ??
                    row.original.bookingCreatedAt ??
                    row.original.createdAt,
                ),
              },
              { label: 'Created', value: formatParcelDate(row.original.createdAt) },
              { label: 'Received', value: formatParcelDate(row.original.receivedAt) },
              {
                label: 'Delivered',
                value: formatParcelDate(resolveParcelDeliveredAt(row.original)),
              },
            ]}
          />
        ),
      },
      {
        id: 'customers',
        header: 'Customer',
        cell: ({ row }) => <ParcelSuperSearchCustomersCell parcel={row.original} />,
      },
      {
        id: 'description',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'payment',
        header: 'Payment',
        cell: ({ row }) => <ParcelSuperSearchPaymentCell parcel={row.original} />,
      },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => <ParcelRouteCell parcel={row.original} />,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const rider = resolveParcelRider(row.original);
          return (
            <StackedCell
              lines={[
                {
                  label: 'Status',
                  value: (
                    <Badge variant="secondary">
                      {PARCEL_STATUS_LABELS[row.original.status] ?? `Status ${row.original.status}`}
                    </Badge>
                  ),
                },
                rider ? { label: rider.label, value: rider.name } : null,
                { label: 'Created by', value: row.original.createdByName },
              ]}
              footer={<ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />}
            />
          );
        },
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="outline" aria-label="Parcel actions" className="h-8 w-8">
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onViewDetails(row.original.id)}>
                View Details
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onViewDetails],
  );
}
