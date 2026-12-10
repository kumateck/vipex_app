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
import { useListLeaveTypesQuery, type LeaveType } from '../../api/hr.api';
import { dayCount, orDash } from '../../utils/hr-table-cells';
import { AddLeaveTypeDialog } from './add-leave-type-dialog';

const getRowId = (row: LeaveType) => row.id;

/** Leave types (ERP list template): server search on name and paging over active types. */
export function LeaveTypesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const table = useServerTable();
  const result = useListLeaveTypesQuery(table.request);

  const columns = useMemo<VxColumnDef<LeaveType>[]>(
    () => [
      {
        // Type group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Type',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Code', value: orDash(row.original.code) },
            ]}
          />
        ),
      },
      {
        // Rules group: paid leave and the advance notice.
        id: 'rules',
        header: 'Rules',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-36"
            lines={[
              { label: 'Paid', value: row.original.isPaid ? 'Yes' : 'No' },
              { label: 'Min advance (days)', value: dayCount(row.original.minAdvanceDays) },
            ]}
          />
        ),
      },
      {
        id: 'emergency',
        header: 'Emergency same-day',
        cell: ({ row }) =>
          row.original.allowEmergencySameDay ? (
            <StatusBadge tone="success">Allowed</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">Blocked</StatusBadge>
          ),
      },
    ],
    [],
  );

  const searching = table.search.trim() !== '';
  return (
    <ListPage
      title="Leave types"
      description="Kinds of leave employees can request, and the notice each one needs."
      actions={<Button onClick={() => setIsDialogOpen(true)}>Add leave type</Button>}
    >
      <ServerDataTable
        label="Leave types"
        tableId="hr-leave-types"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={searching ? 'No leave types match this search' : 'No leave types configured'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search leave types',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Leave types could not be loaded.')}
      />
      <AddLeaveTypeDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </ListPage>
  );
}
