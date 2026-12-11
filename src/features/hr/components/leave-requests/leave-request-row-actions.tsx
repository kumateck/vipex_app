import { Button } from '@/components/ui/button';
import { RowActionsCell } from '@/shared/datatable';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { LeaveRequest } from '../../api/hr.api';

type LeaveRequestRowActionsProps = {
  row: LeaveRequest;
  currentEmployeeId: string | null;
  permissions: Set<string>;
  canCreateLeaveRequest: boolean;
  isSubmittingLeaveRequest: boolean;
  isManagerApprovingLeaveRequest: boolean;
  isManagerRejectingLeaveRequest: boolean;
  isApprovingLeaveRequest: boolean;
  isRejectingLeaveRequest: boolean;
  onEdit: (leaveRequest: LeaveRequest) => void;
  onManagerApprove: (id: string) => void | Promise<void>;
  onManagerReject: (id: string) => void | Promise<void>;
  onApprove: (id: string) => void | Promise<void>;
  onReject: (id: string) => void | Promise<void>;
};

export function LeaveRequestRowActions({
  row,
  currentEmployeeId,
  permissions,
  canCreateLeaveRequest,
  isSubmittingLeaveRequest,
  isManagerApprovingLeaveRequest,
  isManagerRejectingLeaveRequest,
  isApprovingLeaveRequest,
  isRejectingLeaveRequest,
  onEdit,
  onManagerApprove,
  onManagerReject,
  onApprove,
  onReject,
}: LeaveRequestRowActionsProps) {
  const canEdit =
    canCreateLeaveRequest &&
    row.status === 0 &&
    (row.managerApprovalStatus === 0 || !row.supervisorEmployeeId) &&
    !isSubmittingLeaveRequest;

  const canManagerAction =
    row.status === 0 &&
    row.managerApprovalStatus === 0 &&
    row.supervisorEmployeeId === currentEmployeeId &&
    permissions.has(PermissionKeys.CanApproveManagedLeaveRequests);

  const canFinalApprove = row.status === 0 && row.managerApprovalStatus === 1;
  const canReject = row.status === 0;

  return (
    <RowActionsCell
      label="Leave request actions"
      primary={
        canFinalApprove ? (
          <Button
            size="sm"
            disabled={isApprovingLeaveRequest}
            onClick={() => void onApprove(row.id)}
          >
            Approve
          </Button>
        ) : canManagerAction ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isManagerApprovingLeaveRequest}
            onClick={() => void onManagerApprove(row.id)}
          >
            Mgr approve
          </Button>
        ) : null
      }
      actions={[
        { label: 'Edit', hidden: !canEdit, onSelect: () => onEdit(row) },
        {
          label: 'Mgr approve',
          hidden: !canManagerAction || !canFinalApprove,
          disabled: isManagerApprovingLeaveRequest,
          onSelect: () => void onManagerApprove(row.id),
        },
        {
          label: 'Mgr reject',
          destructive: true,
          hidden: !canManagerAction,
          disabled: isManagerRejectingLeaveRequest,
          onSelect: () => void onManagerReject(row.id),
        },
        {
          label: 'Reject',
          destructive: true,
          hidden: !canReject,
          disabled: isRejectingLeaveRequest,
          onSelect: () => void onReject(row.id),
        },
      ]}
    />
  );
}
