import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type { ParcelAnalyticsDetail, ParcelAnalyticsReport, ParcelAnalyticsStatus } from '../types';
import { formatCount, formatDays, formatMoney, formatPercent } from '../utils';

type Branch = ParcelAnalyticsReport['branches'][number];

const nums = 'whitespace-nowrap tabular-nums';

function amountsCell(chargePsw: number, receiverOutstandingPsw: number) {
  return (
    <StackedCell
      lines={[
        { label: 'Charges', value: formatMoney(chargePsw), strong: true },
        { label: 'Receiver outstanding', value: formatMoney(receiverOutstandingPsw) },
      ]}
    />
  );
}

function CountLink({
  value,
  label,
  onClick,
}: {
  value: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="link"
      className="h-auto p-0 tabular-nums"
      disabled={!value}
      aria-label={label}
      onClick={onClick}
    >
      {formatCount(value)}
    </Button>
  );
}

/** Status breakdown: Status, Parcels (opens the parcel list), Share, Amounts, Age, Uncollected. */
export function useParcelAnalyticsStatusColumns(onSelect: (status: number) => void) {
  return useMemo<VxColumnDef<ParcelAnalyticsStatus>[]>(
    () => [
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => parcelStatusLabel(row.status),
        cell: ({ row }) => (
          <span className="font-medium">{parcelStatusLabel(row.original.status)}</span>
        ),
      },
      {
        accessorKey: 'parcels',
        header: 'Parcels',
        cell: ({ row }) => (
          <CountLink
            value={row.original.parcels}
            label={`View ${row.original.parcels} parcels: ${parcelStatusLabel(row.original.status)}`}
            onClick={() => onSelect(row.original.status)}
          />
        ),
      },
      {
        accessorKey: 'share',
        header: 'Share',
        cell: ({ row }) => <span className={nums}>{formatPercent(row.original.share)}</span>,
      },
      {
        accessorKey: 'chargePsw',
        header: 'Amounts',
        cell: ({ row }) => amountsCell(row.original.chargePsw, row.original.receiverOutstandingPsw),
      },
      {
        accessorKey: 'averageAgeDays',
        header: 'Average booking age',
        cell: ({ row }) => (
          <span className={nums}>
            {row.original.parcels ? formatDays(row.original.averageAgeDays) : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'uncollected7Days',
        header: 'Uncollected 7+ days',
        cell: ({ row }) => (
          <span className={nums}>{formatCount(row.original.uncollected7Days)}</span>
        ),
      },
    ],
    [onSelect],
  );
}

/**
 * Branch comparison: Branch, Total (opens the branch's parcels), Completion, Amounts, Uncollected,
 * then one count column per status in the report.
 */
export function useParcelAnalyticsBranchColumns(
  report: ParcelAnalyticsReport,
  onSelect: (branchId: string, status?: number) => void,
) {
  const statuses = report.statuses;
  return useMemo<VxColumnDef<Branch>[]>(
    () => [
      {
        accessorKey: 'branchName',
        header: 'Branch',
        cell: ({ row }) => (
          <span className="font-medium whitespace-nowrap">{row.original.branchName}</span>
        ),
      },
      {
        accessorKey: 'parcels',
        header: 'Total',
        cell: ({ row }) => (
          <Button
            variant="link"
            className="h-auto p-0 tabular-nums"
            onClick={() => onSelect(row.original.branchId)}
            aria-label={`View ${row.original.branchName} parcels`}
          >
            {formatCount(row.original.parcels)}
          </Button>
        ),
      },
      {
        accessorKey: 'completionRate',
        header: 'Completion',
        cell: ({ row }) => (
          <span className={nums}>{formatPercent(row.original.completionRate)}</span>
        ),
      },
      {
        accessorKey: 'chargePsw',
        header: 'Amounts',
        cell: ({ row }) => amountsCell(row.original.chargePsw, row.original.receiverOutstandingPsw),
      },
      {
        accessorKey: 'uncollected7Days',
        header: 'Uncollected 7+ days',
        cell: ({ row }) => (
          <span className={nums}>{formatCount(row.original.uncollected7Days)}</span>
        ),
      },
      ...statuses.map<VxColumnDef<Branch>>(({ status }) => ({
        id: `status-${status}`,
        header: parcelStatusLabel(status),
        accessorFn: (row) => row.statuses[status] ?? 0,
        cell: ({ row }) => (
          <CountLink
            value={row.original.statuses[status] ?? 0}
            label={`View ${parcelStatusLabel(status)} parcels for ${row.original.branchName}`}
            onClick={() => onSelect(row.original.branchId, status)}
          />
        ),
      })),
    ],
    [onSelect, statuses],
  );
}

/** Matching parcels: Booking (tracking), Status, Route, Booked on, Amounts. */
export function useParcelAnalyticsDetailColumns() {
  return useMemo<VxColumnDef<ParcelAnalyticsDetail>[]>(
    () => [
      {
        accessorKey: 'bookingCode',
        header: 'Booking',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Booking', value: row.original.bookingCode, strong: true },
              { label: 'Tracking', value: row.original.trackingCode },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => parcelStatusLabel(row.status),
      },
      {
        accessorKey: 'sourceBranchName',
        header: 'Route',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Origin', value: row.original.sourceBranchName, strong: true },
              { label: 'Destination', value: row.original.destinationBranchName },
            ]}
          />
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Booked on',
        cell: ({ row }) => row.original.createdAt.slice(0, 10),
      },
      {
        accessorKey: 'chargePsw',
        header: 'Amounts',
        cell: ({ row }) => amountsCell(row.original.chargePsw, row.original.receiverOutstandingPsw),
      },
    ],
    [],
  );
}
