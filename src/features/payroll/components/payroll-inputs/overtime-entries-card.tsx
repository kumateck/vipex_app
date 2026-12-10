import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import {
  useApprovePayrollOvertimeEntryMutation,
  useListPayrollOvertimeEntriesQuery,
  useRejectPayrollOvertimeEntryMutation,
  type PayrollOvertimeEntry,
} from '../../api/payroll.api';
import { useInputApprovalRule } from '../../hooks/use-input-approval-rule';
import { ApprovalBadge, ApproveRejectButtons } from './input-approval-cells';
import { formatMinutes, formatMoneyPsw } from './payroll-input-utils';

const getRowId = (row: PayrollOvertimeEntry) => row.id;

/** Overtime entries for the chosen cycle, approved or rejected by the employee's supervisor. */
export function OvertimeEntriesCard({
  payrollCycleId,
  onAdd,
}: {
  payrollCycleId: string;
  onAdd: () => void;
}) {
  const query = useListPayrollOvertimeEntriesQuery(payrollCycleId, { skip: !payrollCycleId });
  const canApprove = useInputApprovalRule();
  const [approve, { isLoading: approving }] = useApprovePayrollOvertimeEntryMutation();
  const [reject, { isLoading: rejecting }] = useRejectPayrollOvertimeEntryMutation();

  const columns = useMemo<VxColumnDef<PayrollOvertimeEntry>[]>(
    () => [
      {
        id: 'employee',
        header: 'Employee',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.employeeName, strong: true },
              { label: 'Staff no.', value: row.original.employeeNumber },
            ]}
          />
        ),
      },
      {
        // Overtime group: time worked, hourly rate and multiplier.
        id: 'minutes',
        header: 'Overtime',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-36"
            lines={[
              { label: 'Time', value: formatMinutes(row.original.overtimeMinutes), strong: true },
              { label: 'Rate/hour', value: formatMoneyPsw(row.original.ratePerHourPsw) },
              { label: 'Multiplier', value: `${row.original.multiplierPct}%` },
            ]}
          />
        ),
      },
      {
        // Approval group: approval step, then the note.
        id: 'approval',
        header: 'Approval',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-44"
            lines={[
              {
                label: 'Status',
                value: (
                  <ApprovalBadge
                    status={row.original.approvalStatus}
                    hasManager={Boolean(row.original.supervisorEmployeeId)}
                  />
                ),
              },
              { label: 'Note', value: row.original.notes },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <ApproveRejectButtons
            allowed={canApprove(row.original)}
            approving={approving}
            rejecting={rejecting}
            onApprove={() => void approve({ payrollCycleId, entryId: row.original.id }).unwrap()}
            onReject={() =>
              void reject({ payrollCycleId, entryId: row.original.id, reason: null }).unwrap()
            }
          />
        ),
      },
    ],
    [approve, approving, canApprove, payrollCycleId, reject, rejecting],
  );

  return (
    <ClientDataTable
      label="Overtime entries"
      tableId="payroll-overtime-entries"
      columns={columns}
      getRowId={getRowId}
      rows={payrollCycleId ? query.data : []}
      loading={query.isLoading}
      refreshing={query.isFetching && !query.isLoading}
      error={query.error ? 'Overtime entries could not be loaded.' : null}
      onRetry={query.refetch}
      columnToggle
      emptyTitle={
        payrollCycleId
          ? 'No overtime entries added for this cycle'
          : 'Select a payroll cycle to view overtime entries'
      }
      toolbar={
        <div className="flex w-full justify-end">
          <Button size="sm" disabled={!payrollCycleId} onClick={onAdd}>
            Add overtime
          </Button>
        </div>
      }
    />
  );
}
