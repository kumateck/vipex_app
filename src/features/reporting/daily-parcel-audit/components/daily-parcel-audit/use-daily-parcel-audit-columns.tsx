import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { formatDateTime } from '@/lib/dates';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import type {
  DailyParcelAuditRow,
  DailyParcelAuditView,
} from '../../types/daily-parcel-audit.types';
import { formatMoneyPsw } from '../../utils/daily-parcel-audit.utils';

function deliveryText(row: DailyParcelAuditRow) {
  if (!row.isDelivered) return 'Pending';
  return row.deliveredAt ? formatDateTime(row.deliveredAt) : 'Delivered';
}

/** Reference | Customer | Parcel | Branch | Amounts | Status | Staff | Action. */
export function useDailyParcelAuditColumns(view: DailyParcelAuditView) {
  return useMemo<VxColumnDef<DailyParcelAuditRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Reference',
        accessorFn: (row) => `${row.bookingCode} ${row.trackingCode}`,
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
        id: 'receiver',
        header: 'Customer',
        accessorFn: (row) => `${row.receiverName} ${row.receiverTelephone ?? ''}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Receiver', value: row.original.receiverName, strong: true },
              { label: 'Telephone', value: row.original.receiverTelephone },
            ]}
          />
        ),
      },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => `${row.parcelDetails} ${row.parcelContent}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Details', value: row.original.parcelDetails, strong: true },
              { label: 'Content', value: row.original.parcelContent },
            ]}
          />
        ),
      },
      { accessorKey: 'sourceBranchName', header: 'Branch' },
      {
        id: 'charge',
        header: 'Amounts',
        accessorFn: (row) => row.chargePsw,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Charge', value: formatMoneyPsw(row.original.chargePsw), strong: true },
              view === 'receiver'
                ? { label: 'Receiver paid', value: formatMoneyPsw(row.original.receiverPaidPsw) }
                : { label: 'Sender paid', value: formatMoneyPsw(row.original.senderPaidPsw) },
              view === 'receiver'
                ? { label: 'Credit', value: formatMoneyPsw(row.original.receiverCreditedPsw) }
                : null,
              view === 'receiver'
                ? { label: 'Due', value: formatMoneyPsw(row.original.receiverOutstandingPsw) }
                : null,
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => row.paymentStatus,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Receiver payment', value: row.original.paymentStatus },
              { label: 'Delivery', value: deliveryText(row.original) },
            ]}
          />
        ),
      },
      {
        id: 'officer',
        header: 'Staff',
        accessorFn: (row) =>
          `${row.deliveryOfficer ?? ''} ${view === 'receiver' ? (row.receiverCashier ?? '') : (row.senderCashier ?? '')}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Officer', value: row.original.deliveryOfficer },
              {
                label: 'Cashier',
                value:
                  view === 'receiver' ? row.original.receiverCashier : row.original.senderCashier,
              },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => <ViewParcelDetailsButton parcelId={row.original.parcelId} />,
      },
    ],
    [view],
  );
}
