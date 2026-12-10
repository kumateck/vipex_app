import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import {
  useListDeductionTypesQuery,
  useListEarningTypesQuery,
  type DeductionType,
  type EarningType,
} from '../../api/payroll.api';

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');
const getRowId = (row: { id: string }) => row.id;

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="flex w-full justify-end">
      <Button size="sm" onClick={onClick}>
        {label}
      </Button>
    </div>
  );
}

/** Earning types (first 100, as before). */
export function EarningTypesTable({ onAdd }: { onAdd: () => void }) {
  const query = useListEarningTypesQuery({ pageSize: 100 });
  const columns = useMemo<VxColumnDef<EarningType>[]>(
    () => [
      {
        // Type group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Type',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Code', value: row.original.code },
            ]}
          />
        ),
      },
      {
        // Rules group: how the type is applied.
        id: 'rules',
        header: 'Rules',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Recurring', value: yesNo(row.original.isRecurring) },
              { label: 'Taxable', value: yesNo(row.original.isTaxable) },
            ]}
          />
        ),
      },
    ],
    [],
  );
  return (
    <ClientDataTable
      label="Earning types"
      tableId="payroll-earning-types"
      columns={columns}
      getRowId={getRowId}
      rows={query.data?.data}
      loading={query.isLoading}
      refreshing={query.isFetching && !query.isLoading}
      error={query.error ? 'Earning types could not be loaded.' : null}
      onRetry={query.refetch}
      emptyTitle="No earning types configured"
      toolbar={<AddButton label="Add earning type" onClick={onAdd} />}
    />
  );
}

/** Deduction types (first 100, as before). */
export function DeductionTypesTable({ onAdd }: { onAdd: () => void }) {
  const query = useListDeductionTypesQuery({ pageSize: 100 });
  const columns = useMemo<VxColumnDef<DeductionType>[]>(
    () => [
      {
        // Type group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Type',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Code', value: row.original.code },
            ]}
          />
        ),
      },
      {
        // Rules group: how the type is applied.
        id: 'rules',
        header: 'Rules',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Recurring', value: yesNo(row.original.isRecurring) },
              { label: 'Statutory', value: yesNo(row.original.isStatutory) },
            ]}
          />
        ),
      },
    ],
    [],
  );
  return (
    <ClientDataTable
      label="Deduction types"
      tableId="payroll-deduction-types"
      columns={columns}
      getRowId={getRowId}
      rows={query.data?.data}
      loading={query.isLoading}
      refreshing={query.isFetching && !query.isLoading}
      error={query.error ? 'Deduction types could not be loaded.' : null}
      onRetry={query.refetch}
      emptyTitle="No deduction types configured"
      toolbar={<AddButton label="Add deduction type" onClick={onAdd} />}
    />
  );
}

export { AddButton };
