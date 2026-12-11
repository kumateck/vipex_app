import { Button } from '@/components/ui/button';
import { RowActionsCell } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import { approvalStatusLabel, approvalStatusTone } from './payroll-input-utils';

export function ApprovalBadge({ status, hasManager }: { status: number; hasManager: boolean }) {
  return (
    <StatusBadge tone={approvalStatusTone(status)}>
      {approvalStatusLabel(status, hasManager)}
    </StatusBadge>
  );
}

export function ApproveRejectButtons({
  allowed,
  approving,
  rejecting,
  onApprove,
  onReject,
}: {
  allowed: boolean;
  approving: boolean;
  rejecting: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <RowActionsCell
      label="Approval actions"
      disabled={!allowed}
      primary={
        <Button variant="outline" size="sm" disabled={!allowed || approving} onClick={onApprove}>
          Approve
        </Button>
      }
      actions={[{ label: 'Reject', destructive: true, disabled: rejecting, onSelect: onReject }]}
    />
  );
}
