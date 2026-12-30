import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useMemo, useState } from 'react';
import { StackedCell, tableDate, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AuthUser } from '@/stores/auth-store';
import {
  type TaxProfileMutationInput,
  type TaxProfileRow,
  useCreateTaxProfileMutation,
  useDeleteTaxProfileMutation,
  useListTaxProfilesQuery,
  useUpdateTaxProfileMutation,
} from '../../../api';
import { StatusBadge } from '../../accounting-shared';
import type { SetupAccess } from '../types/accounting-setup.types';
import { createEmptyTaxProfileForm } from '../utils/accounting-setup-utils';
import {
  fromTaxProfileValues,
  taxProfileFormSchema,
  toTaxProfileValues,
} from '../utils/setup-form-values';
import { useEntityForm } from '@/shared/forms';

export function useAccountingSetupTaxProfilesTab({
  companyId,
  access,
  user: _user,
  onSelectProfile,
  onAfterDelete,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
  onSelectProfile?: (profileId: string) => void;
  onAfterDelete?: () => Promise<void>;
}) {
  const form = useEntityForm({
    schema: taxProfileFormSchema,
    defaultValues: toTaxProfileValues(createEmptyTaxProfileForm(companyId)),
  });
  const [editingTaxProfileId, setEditingTaxProfileId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const {
    data: taxProfiles = [],
    isFetching,
    refetch,
  } = useListTaxProfilesQuery({ companyId }, { skip: !companyId || !access.canRead });

  const [createTaxProfile, { isLoading: isCreatingTaxProfile }] = useCreateTaxProfileMutation();
  const [updateTaxProfile, { isLoading: isUpdatingTaxProfile }] = useUpdateTaxProfileMutation();
  const [deleteTaxProfile, { isLoading: isDeletingTaxProfile }] = useDeleteTaxProfileMutation();

  function resetTaxProfileForm() {
    setEditingTaxProfileId(null);
    form.reset(toTaxProfileValues(createEmptyTaxProfileForm(companyId)));
  }

  function openCreateForm() {
    resetTaxProfileForm();
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
  }

  function handleEditTaxProfile(profile: TaxProfileRow) {
    if (!access.canUpdate) {
      toast.error('You do not have permission to edit tax profiles');
      return;
    }

    setEditingTaxProfileId(profile.id);
    onSelectProfile?.(profile.id);
    form.reset(toTaxProfileValues({ companyId, name: profile.name, active: profile.active }));
    setIsFormOpen(true);
  }

  /** Checked payload, or `null` after telling the user what is wrong. */
  function buildTaxProfilePayload() {
    if (editingTaxProfileId ? !access.canUpdate : !access.canCreate) {
      toast.error(
        editingTaxProfileId
          ? 'You do not have permission to update tax profiles'
          : 'You do not have permission to create tax profiles',
      );
      return null;
    }

    if (!companyId) {
      toast.error('Authenticated company is required');
      return null;
    }

    const taxProfileForm = fromTaxProfileValues(form.getValues(), companyId);
    const payload: TaxProfileMutationInput = {
      companyId,
      name: taxProfileForm.name.trim(),
      active: taxProfileForm.active,
    };

    if (!payload.name) {
      toast.error('Tax profile name is required');
      return null;
    }
    return payload;
  }

  async function handleSaveTaxProfile() {
    const payload = buildTaxProfilePayload();
    if (!payload) return;

    try {
      if (editingTaxProfileId) {
        await updateTaxProfile({ id: editingTaxProfileId, body: payload }).unwrap();
        toast.success('Tax profile updated');
      } else {
        await createTaxProfile(payload).unwrap();
        toast.success('Tax profile created');
      }
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save tax profile');
    }
  }

  async function handleDeleteTaxProfile() {
    if (!access.canDelete) {
      toast.error('You do not have permission to delete tax profiles');
      return;
    }
    if (!companyId || !editingTaxProfileId) {
      toast.error('Select a tax profile first');
      return;
    }

    try {
      await deleteTaxProfile({ id: editingTaxProfileId, companyId }).unwrap();
      toast.success('Tax profile deleted');
      closeForm();
      await refetch();
      if (onAfterDelete) await onAfterDelete();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete tax profile');
    }
  }

  const columns = useMemo<VxColumnDef<TaxProfileRow>[]>(
    () => [
      { accessorKey: 'name', header: 'Profile' },
      {
        id: 'dates',
        header: 'Dates',
        enableSorting: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Created', value: tableDate(row.original.createdAt) },
              { label: 'Updated', value: tableDate(row.original.updatedAt) },
            ]}
          />
        ),
      },
      {
        id: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={row.original.active ? 'Active' : 'Inactive'} tone="secondary" />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={!access.canUpdate}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEditTaxProfile(row.original)}>
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [access.canUpdate],
  );

  return {
    access,
    columns,
    editingTaxProfileId,
    isCreatingTaxProfile,
    isDeletingTaxProfile,
    isFetching,
    isUpdatingTaxProfile,
    form,
    taxProfiles,
    isFormOpen,
    openCreateForm,
    closeForm,
    canSaveForm: () => buildTaxProfilePayload() !== null,
    handleDeleteTaxProfile,
    handleSaveTaxProfile,
  };
}
