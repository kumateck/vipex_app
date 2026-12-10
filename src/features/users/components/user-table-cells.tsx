import { Badge } from '@/components/ui/badge';
import { UserType } from '@/db/schemas/enums';
import { CASHIER_TYPE_LABELS, USER_TYPE_LABELS } from '@/shared/access/constants';
import { StackedCell } from '@/shared/datatable';
import type { User } from '../types/user.types';

const USER_STATUS_BADGE_CLASSES: Record<number, string> = {
  0: 'border-status-success/30 bg-status-success-surface text-status-success',
  1: 'border-status-info/30 bg-status-info-surface text-status-info',
  2: 'border-status-danger/30 bg-status-danger-surface text-status-danger',
  3: 'border-status-danger/30 bg-status-danger-surface text-status-danger',
  4: 'border-status-neutral/30 bg-status-neutral-surface text-status-neutral',
  5: 'border-status-warning/30 bg-status-warning-surface text-status-warning',
  6: 'border-status-accent/30 bg-status-accent-surface text-status-accent',
};

/** User: Name, Email, Telephone. */
export function UserIdentityCell({ user }: { user: User }) {
  return (
    <StackedCell
      lines={[
        { label: 'Name', value: user.fullname, strong: true },
        { label: 'Email', value: user.email },
        { label: 'Telephone', value: user.telephone },
      ]}
    />
  );
}

/** Access: Role, Type, and Cashier type for cashiers. */
export function UserAccessCell({ user }: { user: User }) {
  const cashierType =
    user.userType === UserType.CASHIER &&
    user.cashierType !== null &&
    user.cashierType !== undefined
      ? (CASHIER_TYPE_LABELS[user.cashierType] ?? String(user.cashierType))
      : null;
  return (
    <StackedCell
      lines={[
        { label: 'Role', value: user.roleName ?? 'Unassigned role', strong: true },
        { label: 'Type', value: USER_TYPE_LABELS[user.userType] ?? String(user.userType) },
        cashierType ? { label: 'Cashier', value: cashierType } : null,
      ]}
    />
  );
}

/** Employee: Name, Staff no. ("Not linked" when the user has no employee record). */
export function UserEmployeeCell({ user }: { user: User }) {
  if (!user.employeeId) {
    return <p className="text-muted-foreground text-xs">Not linked</p>;
  }
  return (
    <StackedCell
      lines={[
        { label: 'Name', value: user.employeeName ?? 'Employee', strong: true },
        { label: 'Staff no.', value: user.employeeNumber ?? 'No employee code' },
      ]}
    />
  );
}

/** Location: Branch, Location. */
export function UserWorkplaceCell({ user }: { user: User }) {
  return (
    <StackedCell
      lines={[
        { label: 'Branch', value: user.branchName ?? 'Unknown branch', strong: true },
        { label: 'Location', value: user.locationName ?? 'No location' },
      ]}
    />
  );
}

export function UserStatusBadge({ status, label }: { status: number; label: string }) {
  return (
    <Badge
      variant="outline"
      className={
        USER_STATUS_BADGE_CLASSES[status] ?? 'border-border bg-muted text-muted-foreground'
      }
    >
      {label}
    </Badge>
  );
}
