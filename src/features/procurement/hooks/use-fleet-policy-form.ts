import { useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import {
  useCreateProcurementFleetPolicyMutation,
  useGetProcurementFleetPolicyByIdQuery,
  useListProcurementSupplierOptionsQuery,
  useUpdateProcurementFleetPolicyMutation,
} from '../api/procurement.api';
import {
  EMPTY_FLEET_POLICY,
  fleetPolicyFields,
  fleetPolicyFormSchema,
  fleetPolicyToFormValues,
  toCreateFleetPolicyPayload,
  toUpdateFleetPolicyPayload,
} from '../utils/fleet-policy-form';

const LIST_PATH = '/procurement/fleet-policies';

/** Create or edit a fleet procurement policy rule. */
export function useFleetPolicyForm(mode: 'create' | 'edit') {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const isEdit = mode === 'edit';
  const policyQuery = useGetProcurementFleetPolicyByIdQuery(id, { skip: !isEdit || !id });
  const suppliersQuery = useListProcurementSupplierOptionsQuery();
  const values = useMemo(
    () => (policyQuery.data ? fleetPolicyToFormValues(policyQuery.data) : undefined),
    [policyQuery.data],
  );
  const form = useEntityForm({
    schema: fleetPolicyFormSchema,
    defaultValues: EMPTY_FLEET_POLICY,
    values,
  });
  const fields = useMemo(
    () => fleetPolicyFields(mode, suppliersQuery.data ?? [], suppliersQuery.isLoading),
    [mode, suppliersQuery.data, suppliersQuery.isLoading],
  );
  const fieldNames = useMemo(() => fields.map((field) => field.name), [fields]);
  const [createRule] = useCreateProcurementFleetPolicyMutation();
  const [updateRule] = useUpdateProcurementFleetPolicyMutation();
  const { serverError, handleServerError, clearServerError } = useFormServerError(
    form,
    fieldNames,
    isEdit ? 'Failed to update policy rule' : 'Failed to create policy rule',
  );

  const backToList = useCallback(() => navigate(LIST_PATH), [navigate]);

  const onSubmit = form.handleSubmit(async (formValues) => {
    clearServerError();
    try {
      if (isEdit) await updateRule({ id, body: toUpdateFleetPolicyPayload(formValues) }).unwrap();
      else await createRule(toCreateFleetPolicyPayload(formValues)).unwrap();
      toast.success(`Fleet procurement policy rule ${isEdit ? 'updated' : 'created'}`);
      backToList();
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });

  const notFound = isEdit && !policyQuery.isFetching && !policyQuery.data;
  return {
    form,
    fields,
    onSubmit,
    backToList,
    serverError,
    clearServerError,
    isLoading: isEdit && policyQuery.isLoading,
    loadError: notFound ? (policyQuery.error ?? new Error('Policy rule not found.')) : undefined,
    retry: policyQuery.refetch,
    isEdit,
  };
}
