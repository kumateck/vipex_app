import { useMemo } from 'react';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import type { PayslipDetailItem } from '../../api/payroll.api';
import { formatMoneyPsw } from '../payroll-inputs/payroll-input-utils';

const getRowId = (row: PayslipDetailItem) => row.id;

/** Earnings or deductions on a payslip, amounts in the payslip currency. */
export function PayslipItemsTable({
  label,
  items,
  currencyCode,
  emptyTitle,
}: {
  label: string;
  items: readonly PayslipDetailItem[];
  currencyCode: string;
  emptyTitle: string;
}) {
  const columns = useMemo<VxColumnDef<PayslipDetailItem>[]>(
    () => [
      { accessorKey: 'code', header: 'Code' },
      { accessorKey: 'name', header: 'Description' },
      { id: 'source', header: 'Source', cell: ({ row }) => row.original.source ?? '-' },
      {
        id: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="block text-right tabular-nums">
            {formatMoneyPsw(row.original.amountPsw, currencyCode)}
          </span>
        ),
      },
    ],
    [currencyCode],
  );
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">{label}</h2>
      <ClientDataTable
        label={label}
        tableId={`payslip-${label.toLowerCase()}`}
        columns={columns}
        getRowId={getRowId}
        rows={items}
        emptyTitle={emptyTitle}
      />
    </section>
  );
}
