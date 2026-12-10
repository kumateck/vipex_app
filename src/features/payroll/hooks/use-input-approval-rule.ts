import { useCallback, useMemo } from 'react';
import { ApprovalStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore, type AuthUser } from '@/stores/auth-store';

/**
 * Who may approve or reject a payroll input: the employee's supervisor, while it is pending,
 * with the managed-inputs permission. Same rule the cards always applied.
 */
export function useInputApprovalRule() {
  const authUser = useAuthStore((state) => state.user as AuthUser | null);
  const currentEmployeeId = authUser?.employeeId ?? null;
  const canApproveManaged = useMemo(
    () => new Set(authUser?.permissions ?? []).has(PermissionKeys.CanApproveManagedPayrollInputs),
    [authUser?.permissions],
  );
  return useCallback(
    (entry: { approvalStatus: number; supervisorEmployeeId?: string | null }) =>
      entry.approvalStatus === ApprovalStatus.PENDING &&
      entry.supervisorEmployeeId === currentEmployeeId &&
      canApproveManaged,
    [canApproveManaged, currentEmployeeId],
  );
}
