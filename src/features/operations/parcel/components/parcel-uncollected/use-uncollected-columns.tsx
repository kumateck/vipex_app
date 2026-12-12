import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/dates';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';

function formatCurrency(amountPsw: number | null | undefined) {
  return `GHS ${(Number(amountPsw ?? 0) / 100).toFixed(2)}`;
}

/** Booking | Customer | Age | Storage (accrued, owed, start) | Parcel | Action. */
export function useUncollectedColumns() {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1">
            <span className="font-medium">{row.original.bookingCode}</span>
            {row.original.receivingOfficeName ? (
              <span className="text-muted-foreground text-xs">
                {pickupOfficeLabel(
                  row.original.pickupLocationName,
                  row.original.receivingOfficeName,
                )}
              </span>
            ) : null}
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        id: 'age',
        header: 'Age',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Days',
                value: row.original.ageingDays != null ? `${row.original.ageingDays} days` : '-',
                adornment: row.original.isParcelAged ? (
                  <Badge variant="destructive">Aged</Badge>
                ) : null,
              },
            ]}
          />
        ),
      },
      {
        id: 'storage',
        header: 'Storage',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Accrued',
                value: formatCurrency(
                  row.original.storageAccruedPsw ?? row.original.storageChargePsw,
                ),
              },
              { label: 'Owed', value: formatCurrency(row.original.storageChargePsw), strong: true },
              {
                label: 'Start',
                value: row.original.storageChargeStartAt
                  ? formatDateTime(row.original.storageChargeStartAt)
                  : '-',
              },
            ]}
          />
        ),
      },
      {
        accessorKey: 'parcelDetails',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => <ViewParcelDetailsButton parcelId={row.original.id} />,
      },
    ],
    [],
  );
}
