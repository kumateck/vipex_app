import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { PayrollItemType } from '@/db/schemas/enums';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import {
  useApprovePayrollManualAdjustmentMutation,
  useListPayrollManualAdjustmentsQuery,
  useRejectPayrollManualAdjustmentMutation,
  type PayrollManualAdjustment,
} from '../../api/payroll.api';
import { useInputApprovalRule } from '../../hooks/use-input-approval-rule';
import { ApprovalBadge, ApproveRejectButtons } from './input-approval-cells';
import { formatMoneyPsw } from './payroll-input-utils';

const getRowId = (row: PayrollManualAdjustment) => row.id;
const isDeduction = (row: PayrollManualAdjustment) => row.itemType === PayrollItemType.DEDUCTION;

/** One-off earnings and deductions for the chosen cycle, approved by the employee's supervisor. */
export function ManualAdjustmentsCard({
  payrollCycleId,
  onAdd,
}: {
  payrollCycleId: string;
  onAdd: () => void;
}) {
  const query = useListPayrollManualAdjustmentsQuery(payrollCycleId, { skip: !payrollCycleId });
  const canApprove = useInputApprovalRule();
  const [approve, { isLoading: approving }] = useApprovePayrollManualAdjustmentMutation();
  const [reject, { isLoading: rejecting }] = useRejectPayrollManualAdjustmentMutation();

  const columns = useMemo<VxColumnDef<PayrollManualAdjustment>[]>(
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
        // Adjustment group: name, code, kind and tax treatment.
        id: 'code',
        header: 'Adjustment',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Code', value: row.original.code },
              { label: 'Type', value: isDeduction(row.original) ? 'Deduction' : 'Earning' },
              {
                label: 'Taxable',
                value: isDeduction(row.original) ? 'No' : row.original.isTaxable ? 'Yes' : 'No',
              },
            ]}
          />
        ),
      },
      { id: 'amount', header: 'Amount', cell: ({ row }) => formatMoneyPsw(row.original.amountPsw) },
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
      label="Manual adjustments"
      tableId="payroll-manual-adjustments"
      columns={columns}
      getRowId={getRowId}
      rows={payrollCycleId ? query.data : []}
      loading={query.isLoading}
      refreshing={query.isFetching && !query.isLoading}
      error={query.error ? 'Manual adjustments could not be loaded.' : null}
      onRetry={query.refetch}
      columnToggle
      emptyTitle={
        payrollCycleId
          ? 'No manual adjustments added for this cycle'
          : 'Select a payroll cycle to view manual adjustments'
      }
      toolbar={
        <div className="flex w-full justify-end">
          <Button size="sm" disabled={!payrollCycleId} onClick={onAdd}>
            Add adjustment
          </Button>
        </div>
      }
    />
  );
}
