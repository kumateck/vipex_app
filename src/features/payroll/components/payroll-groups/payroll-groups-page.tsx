import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import { useListPayrollGroupsQuery, type PayrollGroup } from '../../api/payroll.api';
import { AddPayrollGroupDialog } from './add-payroll-group-dialog';

const getRowId = (row: PayrollGroup) => row.id;

/** Frequency 0 is monthly; other codes show the number, as before. */
const frequencyLabel = (code: number) => (code === 0 ? 'Monthly' : String(code));

/** Payroll groups (ERP list template): server search on name and paging over active groups. */
export function PayrollGroupsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const table = useServerTable();
  const result = useListPayrollGroupsQuery(table.request);

  const columns = useMemo<VxColumnDef<PayrollGroup>[]>(
    () => [
      {
        // Group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Group',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Frequency', value: frequencyLabel(row.original.payFrequency) },
              { label: 'Currency', value: row.original.currencyCode },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge tone={row.original.isActive ? 'success' : 'neutral'}>
            {row.original.isActive ? 'Active' : 'Inactive'}
          </StatusBadge>
        ),
      },
    ],
    [],
  );

  const searching = table.search.trim() !== '';
  return (
    <ListPage
      title="Payroll groups"
      description="Groups of employees paid together, with their pay frequency and currency."
      actions={<Button onClick={() => setIsDialogOpen(true)}>Add payroll group</Button>}
    >
      <ServerDataTable
        label="Payroll groups"
        tableId="payroll-groups"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={searching ? 'No payroll groups match this search' : 'No payroll groups yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search payroll groups',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Payroll groups could not be loaded.')}
      />
      <AddPayrollGroupDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </ListPage>
  );
}
