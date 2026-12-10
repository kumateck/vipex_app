import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { BranchType } from '@/db/schemas/enums';
import { useListRoleOptionsQuery } from '@/features/rbac';
import type { UserType } from '@/shared/access/constants';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import {
  useListUsersQuery,
  useResendSetupInviteMutation,
  useUpdateUserStatusMutation,
} from '../api/users.api';
import type { User } from '../types/user.types';
import { getUserErrorMessage } from '../utils/user-error';

/** Users list: scope by the signed-in user's branch, role and user-type filters, row actions. */
export function useUsersList(status: number | null, statuses: string | null) {
  const authUser = useAuthStore((state) => state.user);
  const companyId = authUser?.company?.id ?? null;
  const branchType = authUser?.branch?.type ?? null;
  const branchId = authUser?.branch?.id;
  const locationId = authUser?.locationId;
  const [roleId, setRoleId] = useState(ALL);
  const [userType, setUserType] = useState(ALL);
  const [employeeLinkUser, setEmployeeLinkUser] = useState<User | null>(null);
  const { data: roles = [] } = useListRoleOptionsQuery({ companyId }, { skip: !companyId });

  // Same filter keys the API always received.
  const filters = useMemo(
    () => ({
      companyId,
      branchId: branchType === BranchType.HEADOFFICE ? undefined : (branchId ?? undefined),
      locationId: locationId ?? undefined,
      roleId: roleId === ALL ? undefined : roleId,
      userType: userType === ALL ? undefined : (Number(userType) as UserType),
      status: status ?? undefined,
      statuses: statuses ?? undefined,
    }),
    [branchId, branchType, companyId, locationId, roleId, status, statuses, userType],
  );
  const table = useServerTable({ filters });
  const result = useListUsersQuery(table.request, { skip: !companyId });

  const [resendSetupInvite, { isLoading: isResendingInvite }] = useResendSetupInviteMutation();
  const [updateUserStatus, { isLoading: isUpdatingStatus }] = useUpdateUserStatusMutation();

  const resendInvite = useCallback(
    async (user: User) => {
      try {
        await resendSetupInvite({ id: user.id, force: true }).unwrap();
        toast.success('Invitation email resent successfully');
      } catch (error) {
        toast.error(getUserErrorMessage(error));
      }
    },
    [resendSetupInvite],
  );

  const toggleStatus = useCallback(
    async (user: User) => {
      const nextStatus = user.status === 0 ? 4 : 0;
      const actionLabel = nextStatus === 0 ? 'activated' : 'set to inactive';
      try {
        await updateUserStatus({ id: user.id, status: nextStatus }).unwrap();
        toast.success(`User ${actionLabel} successfully`);
      } catch (error) {
        toast.error(getUserErrorMessage(error));
      }
    },
    [updateUserStatus],
  );

  const roleOptions = useMemo(
    () => roles.map((role) => ({ value: role.id, label: role.name })),
    [roles],
  );
  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setRoleId(ALL);
    setUserType(ALL);
  }, [setSearch]);

  return {
    table,
    tableProps: serverListProps(table, result, 'Users could not be loaded.'),
    roleId,
    setRoleId,
    roleOptions,
    userType,
    setUserType,
    filtered: table.search.trim() !== '' || roleId !== ALL || userType !== ALL,
    reset,
    employeeLinkUser,
    setEmployeeLinkUser,
    isResendingInvite,
    isUpdatingStatus,
    resendInvite,
    toggleStatus,
  };
}
