import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { formatMoney } from '../../accounting-shared';
import { AccountingClientTable } from '../../accounting-table';

type StatementLine = {
  accountCode: string;
  accountName: string;
  amountPsw: number;
};

const getRowId = (row: StatementLine) => row.accountCode;

export function StatementLinesTable({ rows, label }: { rows: StatementLine[]; label: string }) {
  const columns = useMemo<VxColumnDef<StatementLine>[]>(
    () => [
      {
        id: 'accountCode',
        header: 'Account',
        accessorFn: (row) => `${row.accountCode} ${row.accountName}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Code', value: row.original.accountCode, strong: true },
              { label: 'Name', value: row.original.accountName },
            ]}
          />
        ),
      },
      {
        id: 'amount',
        header: 'Amount',
        accessorFn: (row) => formatMoney(row.amountPsw),
      },
    ],
    [],
  );

  return (
    <AccountingClientTable
      label={label}
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      searchPlaceholder="Search report lines"
      emptyTitle="No lines in this period"
    />
  );
}
