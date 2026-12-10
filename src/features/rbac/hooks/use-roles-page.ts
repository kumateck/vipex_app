import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BranchType } from '@/db/schemas/enums';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import {
  type Role,
  useCreateRoleMutation,
  useDeleteRoleMutation,
  useListRoleOptionsQuery,
  useListRolesQuery,
  useUpdateRoleMutation,
} from '../api/rbac.api';

/** Roles list with create (blank or duplicate), rename, delete and the permissions link. */
export function useRolesPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const companyId = authUser?.company?.id ?? null;
  const canManageRoles = authUser?.branch?.type === BranchType.HEADOFFICE;
  const filters = useMemo(() => ({ companyId }), [companyId]);
  const table = useServerTable({ filters });

  const [createRole, { isLoading: isCreatingRole }] = useCreateRoleMutation();
  const [updateRole, { isLoading: isUpdatingRole }] = useUpdateRoleMutation();
  const [deleteRole] = useDeleteRoleMutation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [roleNameInput, setRoleNameInput] = useState('');
  const [createMode, setCreateMode] = useState<'blank' | 'duplicate'>('blank');
  const [duplicateRoleId, setDuplicateRoleId] = useState('');

  const result = useListRolesQuery(table.request, { skip: !companyId });
  const { data: roleOptionsData, isLoading: isLoadingRoleOptions } = useListRoleOptionsQuery(
    { companyId, includeDeleted: false },
    { skip: !companyId },
  );
  const roleOptions = useMemo(() => roleOptionsData ?? [], [roleOptionsData]);
  const duplicateRoleName = useMemo(
    () => roleOptions.find((role) => role.id === duplicateRoleId)?.name ?? '',
    [duplicateRoleId, roleOptions],
  );

  useEffect(() => {
    if (createMode !== 'duplicate') return;
    if (!duplicateRoleName) return;
    setRoleNameInput((current) => (current.trim().length ? current : `${duplicateRoleName} copy`));
  }, [createMode, duplicateRoleName]);

  const openCreateDialog = useCallback(() => {
    setSelectedRole(null);
    setCreateMode('blank');
    setDuplicateRoleId('');
    setRoleNameInput('');
    setIsCreateOpen(true);
  }, []);

  const openRenameDialog = useCallback((role: Role) => {
    setSelectedRole(role);
    setRoleNameInput(role.name);
    setIsRenameOpen(true);
  }, []);

  const openPermissionsPage = useCallback(
    (role: Role) => navigate(`/permissions?roleId=${encodeURIComponent(role.id)}`),
    [navigate],
  );

  const handleCreateRole = async () => {
    const name = roleNameInput.trim();
    if (!name) return toast.error('Role name is required');
    try {
      await createRole({ name }).unwrap();
      toast.success('Role created');
      setIsCreateOpen(false);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create role');
    }
  };

  const handleRenameRole = async () => {
    if (!selectedRole) return;
    const name = roleNameInput.trim();
    if (!name) return toast.error('Role name is required');
    try {
      await updateRole({ id: selectedRole.id, name }).unwrap();
      toast.success('Role updated');
      setIsRenameOpen(false);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update role');
    }
  };

  const handleDeleteRole = async (role: Role) => {
    try {
      await deleteRole(role.id).unwrap();
      toast.success('Role deleted');
      setRoleToDelete(null);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete role');
    }
  };

  return {
    table,
    tableProps: serverListProps(table, result, 'Roles could not be loaded.'),
    canManageRoles,
    isCreateOpen,
    setIsCreateOpen,
    isRenameOpen,
    setIsRenameOpen,
    roleToDelete,
    setRoleToDelete,
    roleNameInput,
    setRoleNameInput,
    createMode,
    setCreateMode,
    duplicateRoleId,
    setDuplicateRoleId,
    roleOptions,
    isLoadingRoleOptions,
    isCreatingRole,
    isUpdatingRole,
    openCreateDialog,
    openRenameDialog,
    openPermissionsPage,
    handleCreateRole,
    handleRenameRole,
    handleDeleteRole,
  };
}
