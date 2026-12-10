import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { TAX_AMOUNT_COLUMNS } from '@/shared/tax-data';
import type { TaxDataRow } from '../types';
import { taxDataMoney } from '../utils';

export type TaxDataTableMode = 'records' | 'selection';

const money = (value: number) => taxDataMoney(Number(value));

/**
 * Grouped columns for the tax records and export list tables: Action · Parcel · Route · Sender ·
 * Receiver · Goods · Tax · Payments. Every value of the old flat table is still shown.
 */
export function useTaxDataColumns({
  mode,
  disabled,
  versions,
  onAdd,
  onRemove,
}: {
  mode: TaxDataTableMode;
  disabled: boolean;
  versions: Map<string, string>;
  onAdd: (rows: TaxDataRow[]) => void;
  onRemove: (id: string) => void;
}) {
  return useMemo<VxColumnDef<TaxDataRow>[]>(
    () => [
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row: { original: row } }) =>
          mode === 'records' ? (
            <Button
              variant="outline"
              size="sm"
              disabled={disabled || versions.get(row.parcelId) === row.version}
              aria-label={`Add ${row.trackingCode} to export list`}
              onClick={() => onAdd([row])}
            >
              {versions.get(row.parcelId) === row.version
                ? 'Added'
                : versions.has(row.parcelId)
                  ? 'Update'
                  : 'Add'}
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-label={`Remove ${row.trackingCode} from export list`}
              onClick={() => onRemove(row.parcelId)}
            >
              Remove
            </Button>
          ),
      },
      {
        id: 'bookingCode',
        header: 'Parcel',
        accessorFn: (row) => row.bookingCode,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Invoice', value: row.bookingCode || '—', strong: true },
              { label: 'Tracking', value: row.trackingCode || '—' },
              { label: 'Booked', value: row.bookedOn || '—' },
            ]}
          />
        ),
      },
      {
        id: 'route',
        header: 'Route',
        accessorFn: (row) => row.sourceBranchName,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'From', value: row.sourceBranchName || '—' },
              { label: 'To', value: row.destinationBranchName || '—' },
            ]}
          />
        ),
      },
      {
        id: 'sender',
        header: 'Sender',
        accessorFn: (row) => row.senderName,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.senderName || '—' },
              { label: 'Telephone', value: row.senderTelephone || '—' },
            ]}
          />
        ),
      },
      {
        id: 'receiver',
        header: 'Receiver',
        accessorFn: (row) => row.receiverName,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.receiverName || '—' },
              { label: 'Telephone', value: row.receiverTelephone || '—' },
            ]}
          />
        ),
      },
      {
        id: 'goods',
        header: 'Goods',
        accessorFn: (row) => row.parcelValuePsw,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Content', value: row.parcelContent || '—' },
              { label: 'Details', value: row.parcelDetails || '—' },
              { label: 'Value', value: money(row.parcelValuePsw) },
            ]}
          />
        ),
      },
      {
        id: 'taxTotalPsw',
        header: 'Tax (GHS)',
        accessorFn: (row) => row.taxTotalPsw,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={TAX_AMOUNT_COLUMNS.map(([key, label]) => ({
              label,
              value: <span className="tabular-nums">{money(row[key])}</span>,
              strong: key === 'taxTotalPsw',
            }))}
          />
        ),
      },
      {
        id: 'paymentCount',
        header: 'Payments',
        accessorFn: (row) => row.paymentCount,
        cell: ({ row: { original: row } }) => (
          <StackedCell
            lines={[
              { label: 'Principal payments', value: row.paymentCount },
              { label: 'Tax confirmed', value: row.confirmed ? 'Yes' : 'No' },
            ]}
          />
        ),
      },
    ],
    [disabled, mode, onAdd, onRemove, versions],
  );
}
