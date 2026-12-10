import { useMemo } from 'react';
import type { DailyCashierSalesToBePaidRow } from '@/features/reporting/api/reporting.api';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { PAYMENT_METHOD_LABELS } from './daily-cashier-sales-constants';
import type { CashierSalesRouteSummary } from './daily-cashier-sales-route-summary';
import type { DailyCashierSalesDisplayTransaction } from './daily-cashier-sales-types';
import { formatDateTime, formatMoneyPsw } from './daily-cashier-sales-utils';

type Transaction = DailyCashierSalesDisplayTransaction;

const money = (value: number) => (
  <span className="whitespace-nowrap tabular-nums">{formatMoneyPsw(value)}</span>
);

/** Payments: Payment Time, Booking, Route, Parcel, Customer (payer, who paid), Method, Amount. */
export function useCashierTransactionColumns() {
  return useMemo<VxColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: 'receivedAt',
        header: 'Payment Time',
        cell: ({ row }) => formatDateTime(row.original.receivedAt),
      },
      { accessorKey: 'bookingCode', header: 'Booking' },
      {
        id: 'route',
        header: 'Route',
        accessorFn: (row) => row.sourceBranchName || row.sourceBranchId,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Source',
                value: row.original.sourceBranchName || row.original.sourceBranchId,
                strong: true,
              },
              {
                label: 'Destination',
                value: row.original.destinationBranchName || row.original.destinationBranchId,
              },
            ]}
          />
        ),
      },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => row.parcelDetails,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Details', value: row.original.parcelDetails || '-', strong: true },
              { label: 'Content', value: row.original.parcelContent || '-' },
            ]}
          />
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        accessorFn: (row) => row.payerName,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Payer', value: row.original.payerName, strong: true },
              { label: 'Telephone', value: row.original.payerTelephone || '-' },
              { label: 'Who paid', value: row.original.whoPaid },
            ]}
          />
        ),
      },
      {
        id: 'method',
        header: 'Method',
        accessorFn: (row) => PAYMENT_METHOD_LABELS[row.method] ?? String(row.method),
      },
      {
        accessorKey: 'grossAmountPsw',
        header: 'Amount Paid',
        cell: ({ row }) =>
          row.original.isDeliveryCashierGroup ? (
            <StackedCell
              lines={[
                {
                  label: 'Paid',
                  value: formatMoneyPsw(row.original.grossAmountPsw),
                  strong: true,
                },
                { label: 'To Be Paid', value: formatMoneyPsw(row.original.toBePaidAmountPsw) },
                {
                  label: 'Delivery Fee',
                  value: formatMoneyPsw(row.original.deliveryFeeAmountPsw),
                },
              ]}
            />
          ) : (
            <span className="font-semibold">{money(row.original.grossAmountPsw)}</span>
          ),
      },
    ],
    [],
  );
}

/** To Be Paid: Created, Booking, Parcel, Customer (sender, receiver), To Be Paid. */
export function useCashierToBePaidColumns() {
  return useMemo<VxColumnDef<DailyCashierSalesToBePaidRow>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: 'Created Time',
        cell: ({ row }) => formatDateTime(row.original.createdAt),
      },
      { accessorKey: 'bookingCode', header: 'Booking' },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => row.parcelDetails,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Details', value: row.original.parcelDetails || '-', strong: true },
              { label: 'Content', value: row.original.parcelContent || '-' },
            ]}
          />
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        accessorFn: (row) => row.senderName ?? '',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Sender', value: row.original.senderName ?? '-', strong: true },
              { label: 'Telephone', value: row.original.senderTelephone || '-' },
              { label: 'Receiver', value: row.original.receiverName ?? '-' },
              { label: 'Telephone', value: row.original.receiverTelephone || '-' },
            ]}
          />
        ),
      },
      {
        accessorKey: 'plannedToBePaidPsw',
        header: 'To Be Paid',
        cell: ({ row }) => money(row.original.plannedToBePaidPsw),
      },
    ],
    [],
  );
}

/** Sales by route: Route, Payments, Collected (by cashier module), Payment (cash mix), Total. */
export function useCashierRouteColumns() {
  return useMemo<VxColumnDef<CashierSalesRouteSummary>[]>(
    () => [
      {
        accessorKey: 'sourceBranchName',
        header: 'Route',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Source', value: row.original.sourceBranchName, strong: true },
              { label: 'Destination', value: row.original.destinationBranchName },
            ]}
          />
        ),
      },
      { accessorKey: 'transactions', header: 'Payments' },
      {
        accessorKey: 'senderPsw',
        header: 'Collected',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Sender', value: formatMoneyPsw(row.original.senderPsw) },
              { label: 'Receiver', value: formatMoneyPsw(row.original.receiverPsw) },
              { label: 'Delivery', value: formatMoneyPsw(row.original.deliveryPsw) },
            ]}
          />
        ),
      },
      {
        accessorKey: 'cashPsw',
        header: 'Payment',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Cash', value: formatMoneyPsw(row.original.cashPsw) },
              { label: 'Non-cash', value: formatMoneyPsw(row.original.nonCashPsw) },
            ]}
          />
        ),
      },
      {
        accessorKey: 'grossPsw',
        header: 'Total',
        cell: ({ row }) => <span className="font-semibold">{money(row.original.grossPsw)}</span>,
      },
    ],
    [],
  );
}
