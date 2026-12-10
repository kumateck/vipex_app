import { useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import {
  useCreateProcurementSupplierMutation,
  useGetProcurementSupplierByIdQuery,
  useUpdateProcurementSupplierMutation,
} from '../api/procurement.api';
import {
  EMPTY_SUPPLIER,
  SUPPLIER_FIELD_NAMES,
  supplierFormSchema,
  supplierToFormValues,
  toSupplierPayload,
} from '../utils/supplier-form';

const LIST_PATH = '/procurement/suppliers';

/** Create or edit a supplier: loads the record for edit, validates, saves and returns to the list. */
export function useSupplierForm(mode: 'create' | 'edit') {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const isEdit = mode === 'edit';
  const supplierQuery = useGetProcurementSupplierByIdQuery(id, { skip: !isEdit || !id });
  const values = useMemo(
    () => (supplierQuery.data ? supplierToFormValues(supplierQuery.data) : undefined),
    [supplierQuery.data],
  );
  const form = useEntityForm({ schema: supplierFormSchema, defaultValues: EMPTY_SUPPLIER, values });
  const [createSupplier] = useCreateProcurementSupplierMutation();
  const [updateSupplier] = useUpdateProcurementSupplierMutation();
  const failure = isEdit ? 'Failed to update supplier' : 'Failed to create supplier';
  const { serverError, handleServerError, clearServerError } = useFormServerError(
    form,
    SUPPLIER_FIELD_NAMES,
    failure,
  );

  const backToList = useCallback(() => navigate(LIST_PATH), [navigate]);

  const onSubmit = form.handleSubmit(async (formValues) => {
    clearServerError();
    const body = toSupplierPayload(formValues);
    try {
      if (isEdit) await updateSupplier({ id, body }).unwrap();
      else await createSupplier(body).unwrap();
      toast.success(isEdit ? 'Supplier updated' : 'Supplier created');
      backToList();
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });

  const notFound = isEdit && !supplierQuery.isFetching && !supplierQuery.data;
  return {
    form,
    onSubmit,
    backToList,
    serverError,
    clearServerError,
    isLoading: isEdit && supplierQuery.isLoading,
    loadError: notFound ? (supplierQuery.error ?? new Error('Supplier not found.')) : undefined,
    retry: supplierQuery.refetch,
    isEdit,
  };
}
