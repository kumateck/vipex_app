import { useCallback, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useParams } from 'react-router-dom';
import { useListBranchOptionsQuery } from '@/features/branches';
import { useEntityForm } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useInventoryFormSubmit } from '../../shared';
import {
  useCreateInventoryLocationMutation,
  useGetInventoryLocationQuery,
  useListInventoryLocationOptionsQuery,
  useUpdateInventoryLocationMutation,
} from '../api/inventory-locations.api';
import {
  EMPTY_INVENTORY_LOCATION,
  INVENTORY_LOCATION_FIELD_NAMES,
  inventoryLocationFields,
  inventoryLocationFormSchema,
  inventoryLocationToFormValues,
  toInventoryLocationMutationInput,
  type InventoryLocationFormValues,
} from '../utils/inventory-location-form';

export const INVENTORY_LOCATIONS_PATH = '/inventory/locations';

/** Create or edit an inventory location, with branch and parent-location options. */
export function useInventoryLocationForm(mode: 'create' | 'edit') {
  const { id = '' } = useParams<{ id: string }>();
  const isEdit = mode === 'edit';
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const query = useGetInventoryLocationQuery(id, { skip: !isEdit || !id });
  const location = isEdit ? query.data : undefined;
  const values = useMemo(
    () => (location ? inventoryLocationToFormValues(location) : undefined),
    [location],
  );
  const form = useEntityForm({
    schema: inventoryLocationFormSchema(mode),
    defaultValues: EMPTY_INVENTORY_LOCATION,
    values,
  });

  const branches = useListBranchOptionsQuery({ companyId }, { skip: isEdit });
  const selectedBranchId = useWatch({ control: form.control, name: 'branchId' });
  const parentParams = useMemo(
    () => ({ companyId, branchId: isEdit ? location?.branchId : selectedBranchId || undefined }),
    [companyId, isEdit, location?.branchId, selectedBranchId],
  );
  const parents = useListInventoryLocationOptionsQuery(parentParams, {
    skip: !companyId || (!isEdit && !selectedBranchId),
  });

  const fields = useMemo(
    () =>
      inventoryLocationFields({
        mode,
        branchOptions: (branches.data ?? []).map((branch) => ({
          value: branch.id,
          label: branch.name,
        })),
        branchesLoading: branches.isLoading,
        parentOptions: (parents.data ?? [])
          .filter((option) => option.id !== location?.id)
          .map((option) => ({ value: option.id, label: option.name })),
        parentsLoading: parents.isLoading,
      }),
    [branches.data, branches.isLoading, location?.id, mode, parents.data, parents.isLoading],
  );

  const [createLocation] = useCreateInventoryLocationMutation();
  const [updateLocation] = useUpdateInventoryLocationMutation();
  const save = useCallback(
    (formValues: InventoryLocationFormValues) => {
      const body = toInventoryLocationMutationInput(mode, formValues);
      return isEdit ? updateLocation({ id, body }).unwrap() : createLocation(body).unwrap();
    },
    [createLocation, id, isEdit, mode, updateLocation],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: INVENTORY_LOCATION_FIELD_NAMES,
    save,
    successMessage: isEdit
      ? 'Inventory location updated successfully'
      : 'Inventory location created successfully',
    redirectTo: INVENTORY_LOCATIONS_PATH,
  });

  return {
    form,
    fields,
    ...submit,
    isEdit,
    loading: isEdit && Boolean(id) && (query.isLoading || (!query.data && !query.error)),
    loadError: isEdit ? (!id ? 'Invalid inventory location id' : query.error) : undefined,
    retry: isEdit && id ? () => void query.refetch() : undefined,
  };
}
