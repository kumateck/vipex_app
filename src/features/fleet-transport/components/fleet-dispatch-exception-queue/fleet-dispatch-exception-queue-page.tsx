import { useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { ALL, FilterBar, FilterSelect, ListPage, SummaryStrip } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { useGetFleetDispatchExceptionQueueQuery } from '../../api/fleet-transport.api';
import { FleetPicker, LIMIT_OPTIONS } from '../fleet-shared';

type ExceptionRow = NonNullable<
  ReturnType<typeof useGetFleetDispatchExceptionQueueQuery>['data']
>['data'][number];

const getRowId = (row: ExceptionRow) => `${row.tripId}:${row.category}`;
const categoryLabel = (value: string) => value.replaceAll('_', ' ');

const COLUMNS: VxColumnDef<ExceptionRow>[] = [
  { accessorKey: 'tripNo', header: 'Trip no.', enableHiding: false },
  {
    id: 'exception',
    accessorFn: (row) => categoryLabel(row.category),
    header: 'Exception',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Category', value: categoryLabel(row.original.category), strong: true },
          { label: 'Reason', value: row.original.reason },
        ]}
      />
    ),
  },
  {
    id: 'assignment',
    header: 'Assignment',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Vehicle', value: row.original.vehiclePlateNumber, strong: true },
          {
            label: 'Driver',
            value: row.original.driverEmployeeName ?? row.original.driverEmployeeId,
          },
          { label: 'Branch', value: row.original.branchName ?? row.original.branchId },
        ]}
      />
    ),
  },
  {
    id: 'period',
    accessorKey: 'plannedStartAt',
    header: 'Period',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-48"
        lines={[
          { label: 'Planned', value: tableDateTime(row.original.plannedStartAt), strong: true },
          { label: 'Planned end', value: tableDateTime(row.original.plannedEndAt) },
          { label: 'Started', value: tableDateTime(row.original.startedAt) },
          { label: 'Ended', value: tableDateTime(row.original.endedAt) },
        ]}
      />
    ),
  },
];

/** Dispatch exceptions (ERP list template): same request, branch and limit as selects. */
export function FleetDispatchExceptionQueuePage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [branchId, setBranchId] = useState(ALL);
  const [limit, setLimit] = useState('300');
  const query = useGetFleetDispatchExceptionQueueQuery({
    branchId: branchId === ALL ? undefined : branchId,
    limit: Number(limit),
  });
  const { data: branches = [] } = useListBranchOptionsQuery({ companyId }, { skip: !companyId });
  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Dispatch exception queue"
      description="Trips missing a schedule or route, in resource conflict or running late."
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Total', value: summary?.total ?? 0 },
            { label: 'Missing schedule', value: summary?.missingSchedule ?? 0, tone: 'warning' },
            { label: 'Route unassigned', value: summary?.routeUnassigned ?? 0, tone: 'warning' },
            { label: 'Resource conflict', value: summary?.resourceConflict ?? 0, tone: 'danger' },
            {
              label: 'Delayed in-progress',
              value: summary?.delayedInProgress ?? 0,
              tone: 'danger',
            },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Dispatch exceptions"
        tableId="fleet-dispatch-exceptions"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Dispatch exceptions could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No dispatch exceptions found for current filters"
        toolbar={
          <FilterBar active={branchId !== ALL} onReset={() => setBranchId(ALL)}>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={branchId}
              onChange={setBranchId}
              options={branchOptions}
            />
            <FleetPicker
              label="Limit"
              placeholder="Limit"
              value={limit}
              onChange={setLimit}
              options={LIMIT_OPTIONS}
              className="w-40"
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}
