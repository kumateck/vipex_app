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
import { useListJobTitlesQuery, type JobTitle } from '../../api/hr.api';
import { ActiveBadge, dayCount, orDash } from '../../utils/hr-table-cells';
import { AddJobTitleDialog } from './add-job-title-dialog';

const getRowId = (row: JobTitle) => row.id;

/** Job titles (ERP list template): server search on name and paging over active titles. */
export function JobTitlesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const table = useServerTable();
  const result = useListJobTitlesQuery(table.request);

  const columns = useMemo<VxColumnDef<JobTitle>[]>(
    () => [
      {
        // Title group (name, code, department): sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Title',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Code', value: orDash(row.original.code) },
              { label: 'Department', value: orDash(row.original.departmentName) },
            ]}
          />
        ),
      },
      {
        id: 'defaultLeaveDays',
        header: 'Default leave days',
        cell: ({ row }) => dayCount(row.original.defaultLeaveDays),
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
      title="Job titles"
      description="Roles employees hold, with their department and default annual leave."
      actions={<Button onClick={() => setIsDialogOpen(true)}>Add job title</Button>}
    >
      <ServerDataTable
        label="Job titles"
        tableId="hr-job-titles"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={searching ? 'No job titles match this search' : 'No job titles yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search job titles',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Job titles could not be loaded.')}
      />
      <AddJobTitleDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </ListPage>
  );
}
