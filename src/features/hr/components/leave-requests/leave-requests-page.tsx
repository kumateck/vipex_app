import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ServerDataTable, serverListProps, type VxColumnDef } from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import type { LeaveRequest } from '../../api/hr.api';
import { useLeaveRequestsPage } from '../../hooks/use-leave-requests-page';
import { leaveRequestColumns } from '../../utils/leave-request-columns';
import { LeaveRequestCreateEditDialog } from './leave-request-create-edit-dialog';
import { LeaveRequestRowActions } from './leave-request-row-actions';

const getRowId = (row: LeaveRequest) => row.id;

/** Leave requests (ERP list template) with manager and HR approval actions per row. */
export function LeaveRequestsPage() {
  const page = useLeaveRequestsPage();
  const { dialog, pending, actions, permissions, currentEmployeeId, canCreate, openEdit } = page;

  const columns = useMemo<VxColumnDef<LeaveRequest>[]>(
    () => [
      ...leaveRequestColumns(),
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <LeaveRequestRowActions
            row={row.original}
            currentEmployeeId={currentEmployeeId}
            permissions={permissions}
            canCreateLeaveRequest={canCreate}
            isSubmittingLeaveRequest={pending.submitting}
            isManagerApprovingLeaveRequest={pending.managerApproving}
            isManagerRejectingLeaveRequest={pending.managerRejecting}
            isApprovingLeaveRequest={pending.approving}
            isRejectingLeaveRequest={pending.rejecting}
            onEdit={openEdit}
            {...actions}
          />
        ),
      },
    ],
    [actions, canCreate, currentEmployeeId, openEdit, pending, permissions],
  );

  return (
    <ListPage
      title="Leave requests"
      description="Requests waiting for the manager, then HR. Approve, reject or edit them here."
      actions={
        <Button disabled={!canCreate} onClick={page.openCreate}>
          Request leave
        </Button>
      }
    >
      <ServerDataTable
        label="Leave requests"
        tableId="hr-leave-requests"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No leave requests found"
        {...serverListProps(page.table, page.result, 'Leave requests could not be loaded.')}
      />
      <LeaveRequestCreateEditDialog
        open={dialog.open}
        mode={dialog.mode}
        employees={page.employees}
        leaveTypeOptions={page.leaveTypeOptions}
        employeeId={dialog.form.employeeId}
        leaveTypeId={dialog.form.leaveTypeId}
        requestRange={dialog.range}
        isEmergency={dialog.form.isEmergency}
        reason={dialog.form.reason}
        isSubmitting={pending.submitting}
        onOpenChange={dialog.onOpenChange}
        onEmployeeIdChange={dialog.setEmployeeId}
        onLeaveTypeIdChange={dialog.setLeaveTypeId}
        onRequestRangeChange={dialog.setRange}
        onIsEmergencyChange={dialog.setIsEmergency}
        onReasonChange={dialog.setReason}
        onSubmit={dialog.submit}
      />
    </ListPage>
  );
}
