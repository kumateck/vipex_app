import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useClientSearch } from '@/shared/datatable';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  type Warehouse,
  type WarehouseMutationInput,
  useCreateWarehouseMutation,
  useDeleteWarehouseMutation,
  useListWarehousesQuery,
  useUpdateWarehouseMutation,
} from '../api/warehouses.api';

function emptyForm(branchId: string): WarehouseMutationInput {
  return { branchId, name: '', description: '', active: true };
}

const NONE: Warehouse[] = [];

/** Warehouse list, create/edit form and delete flow (permissions, requests and toasts). */
export function useWarehousesPage() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? '';
  const defaultBranchId = user?.branch?.id ?? '';
  const canRead = Boolean(user?.permissions?.includes(PermissionKeys.CanReadWarehouses));
  const canCreate = Boolean(user?.permissions?.includes(PermissionKeys.CanCreateWarehouses));
  const canUpdate = Boolean(user?.permissions?.includes(PermissionKeys.CanUpdateWarehouses));
  const canDelete = Boolean(user?.permissions?.includes(PermissionKeys.CanDeleteWarehouses));

  const [form, setForm] = useState(() => emptyForm(defaultBranchId));
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);

  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const result = useListWarehousesQuery(
    { page: 1, pageSize: 20, filters: { companyId } },
    { skip: !companyId || !canRead },
  );
  const { refetch } = result;
  const [createWarehouse, { isLoading: isCreating }] = useCreateWarehouseMutation();
  const [updateWarehouse, { isLoading: isUpdating }] = useUpdateWarehouseMutation();
  const [deleteWarehouse, { isLoading: isDeleting }] = useDeleteWarehouseMutation();

  const branchNameById = useMemo(
    () => new Map(branchOptions.map((branch) => [branch.id, branch.name])),
    [branchOptions],
  );
  const branchName = useCallback(
    (row: Warehouse) => row.branch?.name ?? branchNameById.get(row.branchId) ?? 'Unknown branch',
    [branchNameById],
  );
  const toText = useCallback(
    (row: Warehouse) =>
      `${row.name} ${branchName(row)} ${row.description ?? ''} ${row.active ? 'Active' : 'Inactive'}`,
    [branchName],
  );
  const search = useClientSearch(result.data?.data ?? NONE, toText);

  const resetForm = useCallback(() => {
    setEditing(null);
    setForm(emptyForm(defaultBranchId));
  }, [defaultBranchId]);

  const handleEdit = useCallback(
    (row: Warehouse) => {
      if (!canUpdate) {
        toast.error('You do not have permission to edit warehouses');
        return;
      }
      setEditing(row);
      setForm({
        branchId: row.branchId,
        name: row.name,
        description: row.description ?? '',
        active: row.active,
      });
    },
    [canUpdate],
  );

  async function handleSave() {
    if (editing ? !canUpdate : !canCreate) {
      toast.error(
        editing
          ? 'You do not have permission to update warehouses'
          : 'You do not have permission to create warehouses',
      );
      return;
    }
    if (!form.branchId || !form.name.trim()) {
      toast.error('Branch and warehouse name are required');
      return;
    }
    try {
      if (editing) {
        await updateWarehouse({ id: editing.id, body: form }).unwrap();
        toast.success('Warehouse updated');
      } else {
        await createWarehouse(form).unwrap();
        toast.success('Warehouse created');
      }
      resetForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save warehouse');
    }
  }

  async function handleDelete() {
    if (!canDelete) {
      toast.error('You do not have permission to delete warehouses');
      return;
    }
    if (!deleteTarget) return;
    try {
      await deleteWarehouse(deleteTarget.id).unwrap();
      toast.success('Warehouse deleted');
      setDeleteTarget(null);
      if (editing?.id === deleteTarget.id) resetForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete warehouse');
    }
  }

  return {
    canRead,
    canCreate,
    canUpdate,
    canDelete,
    form,
    setForm,
    editing,
    deleteTarget,
    setDeleteTarget,
    branchOptions,
    branchName,
    search,
    result,
    isCreating,
    isUpdating,
    isDeleting,
    resetForm,
    handleEdit,
    handleSave,
    handleDelete,
  };
}
