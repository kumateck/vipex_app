import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { useListDepartmentsQuery, type Department } from '../../api/hr.api';
import { ActiveBadge, orDash } from '../../utils/hr-table-cells';
import { AddDepartmentDialog } from './add-department-dialog';

const getRowId = (row: Department) => row.id;

/** Departments (ERP list template): server search on name and paging over active departments. */
export function DepartmentsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const table = useServerTable();
  const result = useListDepartmentsQuery(table.request);

  const columns = useMemo<VxColumnDef<Department>[]>(
    () => [
      {
        // Department group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Department',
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
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <ActiveBadge active={row.original.isActive} />,
      },
    ],
    [],
  );

  const searching = table.search.trim() !== '';
  return (
    <ListPage
      title="Departments"
      description="Organisational units that employees and job titles belong to."
      actions={<Button onClick={() => setIsDialogOpen(true)}>Add department</Button>}
    >
      <ServerDataTable
        label="Departments"
        tableId="hr-departments"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={searching ? 'No departments match this search' : 'No departments yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search departments',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Departments could not be loaded.')}
      />
      <AddDepartmentDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </ListPage>
  );
}
