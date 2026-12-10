import { useMemo } from 'react';
import {
  ClientDataTable,
  useClientSearch,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useListCompensationQuery, type EmployeeCompensation } from '../../api/payroll.api';
import { formatMoneyPsw } from '../payroll-inputs/payroll-input-utils';
import { AddButton } from './compensation-type-tables';

const getRowId = (row: EmployeeCompensation) => row.id;
const rowText = (row: EmployeeCompensation) =>
  `${row.employeeName ?? ''} ${row.payrollGroupName ?? ''}`;

/** Current compensation per employee (first 100, as before). Base pay is stored in pesewas. */
export function CompensationAssignmentsTable({ onAssign }: { onAssign: () => void }) {
  const query = useListCompensationQuery({ pageSize: 100 });
  const search = useClientSearch(query.data?.data ?? [], rowText);
  const columns = useMemo<VxColumnDef<EmployeeCompensation>[]>(
    () => [
      {
        id: 'employee',
        header: 'Employee',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.employeeName, strong: true },
              { label: 'Group', value: row.original.payrollGroupName },
            ]}
          />
        ),
      },
      {
        id: 'basePay',
        header: 'Base pay',
        cell: ({ row }) => formatMoneyPsw(row.original.basePayPsw, row.original.currencyCode),
      },
      {
        id: 'effective',
        header: 'Effective',
        cell: ({ row }) => row.original.effectiveFrom?.slice(0, 10) ?? '-',
      },
    ],
    [],
  );
  return (
    <ClientDataTable
      label="Employee compensation"
      tableId="payroll-employee-compensation"
      columns={columns}
      getRowId={getRowId}
      rows={search.rows}
      loading={query.isLoading}
      refreshing={query.isFetching && !query.isLoading}
      error={query.error ? 'Employee compensation could not be loaded.' : null}
      onRetry={query.refetch}
      emptyTitle={
        search.searching ? 'No employees match this search' : 'No employee compensation configured'
      }
      toolbar={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search employees',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
          <AddButton label="Assign compensation" onClick={onAssign} />
        </div>
      }
    />
  );
}
