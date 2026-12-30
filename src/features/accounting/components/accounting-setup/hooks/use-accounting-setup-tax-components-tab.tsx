import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useMemo, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { useEntityForm } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import {
  type TaxComponentMutationInput,
  type TaxComponentRow,
  useCreateTaxComponentMutation,
  useDeleteTaxComponentMutation,
  useListTaxComponentsQuery,
  useListTaxProfilesQuery,
  useUpdateTaxComponentMutation,
} from '../../../api';
import type { SetupAccess } from '../types/accounting-setup.types';
import {
  ALL_TAX_PROFILES,
  createEmptyTaxComponentForm,
  todayDateValue,
} from '../utils/accounting-setup-utils';
import {
  fromTaxComponentValues,
  taxComponentFormSchema,
  toTaxComponentValues,
} from '../utils/setup-form-values';
import { useTaxComponentColumns } from './use-tax-component-columns';

export function useAccountingSetupTaxComponentsTab({
  companyId,
  access,
  user: _user,
  selectedTaxProfileId,
  setSelectedTaxProfileId,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
  selectedTaxProfileId: string;
  setSelectedTaxProfileId: (profileId: string) => void;
}) {
  const [viewingTaxProfileId, setViewingTaxProfileId] = useState(ALL_TAX_PROFILES);
  const form = useEntityForm({
    schema: taxComponentFormSchema,
    defaultValues: toTaxComponentValues(createEmptyTaxComponentForm(companyId)),
  });
  const formProfileId = useWatch({ control: form.control, name: 'profileId' });
  const [editingTaxComponentId, setEditingTaxComponentId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: taxProfiles = [] } = useListTaxProfilesQuery(
    { companyId },
    { skip: !companyId || !access.canRead },
  );

  const effectiveTaxProfileId = selectedTaxProfileId || taxProfiles[0]?.id || '';

  // The profile select used to fall back to the effective profile and to update the shared
  // selection on change; keep both behaviours with the form value.
  useEffect(() => {
    if (!formProfileId && effectiveTaxProfileId) {
      form.setValue('profileId', effectiveTaxProfileId);
    }
  }, [effectiveTaxProfileId, form, formProfileId]);

  useEffect(() => {
    if (formProfileId && formProfileId !== selectedTaxProfileId) {
      setSelectedTaxProfileId(formProfileId);
    }
  }, [formProfileId, selectedTaxProfileId, setSelectedTaxProfileId]);

  const {
    data: taxComponents = [],
    isFetching,
    refetch,
  } = useListTaxComponentsQuery(
    {
      companyId,
      profileId: viewingTaxProfileId === ALL_TAX_PROFILES ? undefined : viewingTaxProfileId,
    },
    { skip: !companyId || !access.canRead },
  );

  const [createTaxComponent, { isLoading: isCreatingTaxComponent }] =
    useCreateTaxComponentMutation();
  const [updateTaxComponent, { isLoading: isUpdatingTaxComponent }] =
    useUpdateTaxComponentMutation();
  const [deleteTaxComponent, { isLoading: isDeletingTaxComponent }] =
    useDeleteTaxComponentMutation();

  const taxProfileNameById = useMemo(
    () => new Map(taxProfiles.map((profile) => [profile.id, profile.name])),
    [taxProfiles],
  );

  function resetTaxComponentForm(profileId = effectiveTaxProfileId) {
    setEditingTaxComponentId(null);
    form.reset(toTaxComponentValues(createEmptyTaxComponentForm(companyId, profileId)));
  }

  function openCreateForm() {
    resetTaxComponentForm();
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
  }

  function handleEditTaxComponent(component: TaxComponentRow) {
    if (!access.canUpdate) {
      toast.error('You do not have permission to edit tax components');
      return;
    }

    setSelectedTaxProfileId(component.profileId);
    setEditingTaxComponentId(component.id);
    form.reset(
      toTaxComponentValues({
        companyId,
        profileId: component.profileId,
        key: component.key,
        numerator: component.numerator,
        denominator: component.denominator,
        inclusive: component.inclusive,
        sortOrder: component.sortOrder,
        startsAt: component.startsAt.slice(0, 10),
        endsAt: component.endsAt ? component.endsAt.slice(0, 10) : null,
        active: component.active,
      }),
    );
    setIsFormOpen(true);
  }

  /** Checked payload, or `null` after telling the user what is wrong. */
  function buildTaxComponentPayload() {
    if (editingTaxComponentId ? !access.canUpdate : !access.canCreate) {
      toast.error(
        editingTaxComponentId
          ? 'You do not have permission to update tax components'
          : 'You do not have permission to create tax components',
      );
      return null;
    }

    if (!companyId) {
      toast.error('Authenticated company is required');
      return null;
    }

    const taxComponentForm = fromTaxComponentValues(form.getValues(), companyId);
    const payload: TaxComponentMutationInput = {
      ...taxComponentForm,
      companyId,
      profileId: taxComponentForm.profileId || effectiveTaxProfileId,
      key: taxComponentForm.key.trim(),
      startsAt: taxComponentForm.startsAt || todayDateValue(),
      endsAt: taxComponentForm.endsAt || null,
    };

    if (!payload.profileId || !payload.key) {
      toast.error('Tax profile and component key are required');
      return null;
    }
    return payload;
  }

  async function handleSaveTaxComponent() {
    const payload = buildTaxComponentPayload();
    if (!payload) return;

    try {
      if (editingTaxComponentId) {
        await updateTaxComponent({ id: editingTaxComponentId, body: payload }).unwrap();
        toast.success('Tax component updated');
      } else {
        await createTaxComponent(payload).unwrap();
        toast.success('Tax component created');
      }
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save tax component');
    }
  }

  async function handleDeleteTaxComponent() {
    if (!access.canDelete) {
      toast.error('You do not have permission to delete tax components');
      return;
    }

    if (!companyId || !editingTaxComponentId) {
      toast.error('Select a tax component first');
      return;
    }

    try {
      await deleteTaxComponent({ id: editingTaxComponentId, companyId }).unwrap();
      toast.success('Tax component deleted');
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete tax component');
    }
  }

  const columns = useTaxComponentColumns({
    canUpdate: access.canUpdate,
    taxProfileNameById,
    onEdit: handleEditTaxComponent,
  });

  return {
    access,
    columns,
    editingTaxComponentId,
    effectiveTaxProfileId,
    isCreatingTaxComponent,
    isDeletingTaxComponent,
    isFetching,
    isUpdatingTaxComponent,
    selectedTaxProfileId,
    setSelectedTaxProfileId,
    setViewingTaxProfileId,
    form,
    formProfileId,
    taxComponents,
    taxProfiles,
    viewingTaxProfileId,
    isFormOpen,
    openCreateForm,
    closeForm,
    canSaveForm: () => buildTaxComponentPayload() !== null,
    handleDeleteTaxComponent,
    handleSaveTaxComponent,
  };
}
