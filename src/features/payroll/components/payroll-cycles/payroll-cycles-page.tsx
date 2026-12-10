import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EntityAuditHistoryCard } from '@/features/audit/components/entity-audit-history-card';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import type { PayrollCycle } from '../../api/payroll.api';
import { usePayrollCycles } from '../../hooks/use-payroll-cycles';
import { cycleStatus, runStatus } from '../../utils/payroll-status';
import { ConfirmCycleActionDialog } from './confirm-cycle-action-dialog';
import { CreatePayrollCycleDialog } from './create-payroll-cycle-dialog';
import { PayrollCycleActions } from './payroll-cycle-actions';
import { PayrollPayslipsTab } from './payroll-payslips-tab';

const getRowId = (row: PayrollCycle) => row.id;

/** Payroll cycles (ERP list template) with the payslips tab and the run audit trail. */
export function PayrollCyclesPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const page = usePayrollCycles();
  const { busy, request, setSelectedCycleId } = page;

  const columns = useMemo<VxColumnDef<PayrollCycle>[]>(
    () => [
      {
        // Cycle group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Cycle',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Group', value: row.original.payrollGroupName },
            ]}
          />
        ),
      },
      {
        id: 'period',
        header: 'Period',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Start', value: row.original.periodStart?.slice(0, 10) },
              { label: 'End', value: row.original.periodEnd?.slice(0, 10) },
            ]}
          />
        ),
      },
      {
        // Status group: cycle status, latest run and journal posting.
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const cycle = cycleStatus(row.original.status);
          const run = runStatus(row.original.latestRunStatus);
          return (
            <StackedCell
              className="min-w-40"
              lines={[
                {
                  label: 'Cycle',
                  value: <StatusBadge tone={cycle.tone}>{cycle.label}</StatusBadge>,
                },
                { label: 'Run', value: <StatusBadge tone={run.tone}>{run.label}</StatusBadge> },
                { label: 'Journal', value: row.original.journalBatchId ? 'Posted' : null },
              ]}
            />
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <PayrollCycleActions
            cycle={row.original}
            busy={busy}
            onAction={request}
            onViewPayslips={setSelectedCycleId}
          />
        ),
      },
    ],
    [busy, request, setSelectedCycleId],
  );

  return (
    <ListPage
      title="Payroll cycles"
      description="Pay periods: run payroll, approve it, post it to the ledger, and review payslips."
      actions={<Button onClick={() => setCreateOpen(true)}>Create cycle</Button>}
    >
      <Tabs defaultValue="cycles" className="space-y-layout">
        <TabsList>
          <TabsTrigger value="cycles">Cycles</TabsTrigger>
          <TabsTrigger value="payslips">Payslips</TabsTrigger>
        </TabsList>
        <TabsContent value="cycles">
          <ClientDataTable
            label="Payroll cycles"
            tableId="payroll-cycles"
            columns={columns}
            getRowId={getRowId}
            rows={page.search.rows}
            loading={page.query.isLoading}
            refreshing={page.query.isFetching && !page.query.isLoading}
            error={page.query.error ? 'Payroll cycles could not be loaded.' : null}
            onRetry={page.query.refetch}
            columnToggle
            emptyTitle={
              page.search.searching ? 'No cycles match this search' : 'No payroll cycles yet'
            }
            toolbar={
              <FilterBar
                search={{
                  value: page.search.search,
                  onChange: page.search.setSearch,
                  placeholder: 'Search cycles or groups',
                }}
                active={page.search.searching}
                onReset={() => page.search.setSearch('')}
              />
            }
          />
        </TabsContent>
        <TabsContent value="payslips">
          <PayrollPayslipsTab
            cycles={page.cycles}
            selectedCycleId={page.selectedCycleId}
            onSelectCycle={setSelectedCycleId}
          />
        </TabsContent>
      </Tabs>
      <EntityAuditHistoryCard
        title="Payroll run history"
        entityType="payroll_run"
        entityId={page.selectedRunId}
      />
      <CreatePayrollCycleDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ConfirmCycleActionDialog
        pending={page.pendingConfirm}
        onCancel={page.cancelConfirm}
        onConfirm={() => void page.confirm()}
      />
    </ListPage>
  );
}
