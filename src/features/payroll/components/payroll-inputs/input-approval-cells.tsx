import { Button } from '@/components/ui/button';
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
    <div className="flex justify-end gap-2">
      <Button variant="outline" size="sm" disabled={!allowed || approving} onClick={onApprove}>
        Approve
      </Button>
      <Button variant="outline" size="sm" disabled={!allowed || rejecting} onClick={onReject}>
        Reject
      </Button>
    </div>
  );
}
