import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { ParcelFullDetails } from '@/features/operations/parcel/api/parcel.api';
import { paymentMethodLabel } from '@/features/operations/parcel/components/parcel-super-search/utils';
import {
  formatMoney,
  formatWhen,
  payerLabel,
  paymentComponentLabel,
  personName,
} from '../utils/parcel-details-format';

export type PaymentRecord = ParcelFullDetails['payments'][number];

/** Payment (For, Paid by, Method, Receipt) | Amount | Recorded (At, By) | Voided (At, By, Reason). */
export function usePaymentRecordColumns(userNames: Record<string, string>) {
  return useMemo<VxColumnDef<PaymentRecord>[]>(
    () => [
      {
        id: 'payment',
        header: 'Payment',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'For', value: paymentComponentLabel(row.original.component), strong: true },
              { label: 'Paid by', value: payerLabel(row.original.payer) },
              { label: 'Method', value: paymentMethodLabel(row.original.method) },
              { label: 'Receipt', value: row.original.receiptNo ?? '-' },
            ]}
          />
        ),
      },
      {
        id: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-medium tabular-nums">
            {formatMoney(row.original.grossAmountPsw)}
          </span>
        ),
      },
      {
        id: 'recorded',
        header: 'Recorded',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'At', value: formatWhen(row.original.receivedAt) },
              { label: 'By', value: personName(userNames, row.original.cashierUserId) },
            ]}
          />
        ),
      },
      {
        id: 'voided',
        header: 'Voided',
        cell: ({ row }) =>
          row.original.voidedAt ? (
            <StackedCell
              lines={[
                { label: 'At', value: formatWhen(row.original.voidedAt) },
                { label: 'By', value: personName(userNames, row.original.voidedBy) },
                row.original.voidReason
                  ? { label: 'Reason', value: row.original.voidReason }
                  : null,
              ]}
            />
          ) : (
            '-'
          ),
      },
    ],
    [userNames],
  );
}
