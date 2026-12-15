import { reportText } from '@/shared/reporting/report-text';
import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type {
  AccountStatementReport,
  MonthlyBranchSummaryReport,
  TrialBalanceReport,
} from '../../../api';
import { formatMoney } from '../../accounting-shared';

type TrialBalanceRow = TrialBalanceReport['rows'][number];
type StatementRow = AccountStatementReport['rows'][number];
type MonthlyRow =
  | MonthlyBranchSummaryReport['incomeRows'][number]
  | MonthlyBranchSummaryReport['expenseRows'][number];

function AccountCell({
  code,
  name,
  nameLabel = 'Name',
}: {
  code: string;
  name: string;
  nameLabel?: string;
}) {
  return (
    <StackedCell
      lines={[
        { label: 'Code', value: code, strong: true },
        { label: nameLabel, value: name },
      ]}
    />
  );
}

/** Columns of the trial balance, account statement and monthly branch summary reports. */
export function useAccountingReportColumns(
  branches: MonthlyBranchSummaryReport['branches'] | undefined,
) {
  const trialBalanceColumns = useMemo<VxColumnDef<TrialBalanceRow>[]>(
    () => [
      {
        id: 'accountCode',
        header: 'Account',
        accessorFn: (row) => `${row.accountCode} ${row.accountName}`,
        cell: ({ row }) => (
          <AccountCell code={row.original.accountCode} name={row.original.accountName} />
        ),
      },
      {
        id: 'debit',
        header: 'Amounts',
        accessorFn: (row) => `${formatMoney(row.debitPsw)} ${formatMoney(row.creditPsw)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Debit', value: formatMoney(row.original.debitPsw) },
              { label: 'Credit', value: formatMoney(row.original.creditPsw) },
            ]}
          />
        ),
      },
    ],
    [],
  );

  const accountStatementColumns = useMemo<VxColumnDef<StatementRow>[]>(
    () => [
      { accessorKey: 'entryDate', header: 'Date' },
      { id: 'memo', header: 'Memo', accessorFn: (row) => reportText(row.memo) },
      {
        id: 'branch',
        header: 'Location',
        accessorFn: (row) => `${row.branchName ?? '-'} ${row.locationName ?? '-'}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Branch', value: row.original.branchName ?? '-', strong: true },
              { label: 'Location', value: row.original.locationName ?? '-' },
            ]}
          />
        ),
      },
      {
        id: 'debit',
        header: 'Amounts',
        accessorFn: (row) =>
          `${formatMoney(row.debitPsw)} ${formatMoney(row.creditPsw)} ${formatMoney(row.runningBalancePsw)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Debit', value: formatMoney(row.original.debitPsw) },
              { label: 'Credit', value: formatMoney(row.original.creditPsw) },
              {
                label: 'Balance',
                value: formatMoney(row.original.runningBalancePsw),
                strong: true,
              },
            ]}
          />
        ),
      },
    ],
    [],
  );

  const monthlyColumns = useMemo<VxColumnDef<MonthlyRow>[]>(() => {
    const branchColumns: VxColumnDef<MonthlyRow>[] = (branches ?? []).map((branch) => ({
      id: branch.branchId,
      header: branch.branchName,
      accessorFn: (row: MonthlyRow) => formatMoney(row.branchAmounts[branch.branchId] ?? 0),
    }));
    return [
      {
        id: 'accountCode',
        header: 'Account',
        accessorFn: (row) => `${row.accountCode} ${row.accountName}`,
        cell: ({ row }) => (
          <AccountCell
            code={row.original.accountCode}
            name={row.original.accountName}
            nameLabel="Description"
          />
        ),
      },
      ...branchColumns,
      { id: 'total', header: 'Total', accessorFn: (row) => formatMoney(row.totalPsw) },
    ];
  }, [branches]);

  return { trialBalanceColumns, accountStatementColumns, monthlyColumns };
}
