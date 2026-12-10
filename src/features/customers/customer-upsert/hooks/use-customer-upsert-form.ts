import { useCallback, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import {
  useCreateCustomerCrmMutation,
  useGetCustomerByIdQuery,
  useUpdateCustomerCrmMutation,
} from '@/features/customers/api';
import {
  BUSINESS_CUSTOMER_TYPE,
  CUSTOMER_FIELD_NAMES,
  EMPTY_CUSTOMER,
  customerToFormValues,
  customerUpsertSchema,
  toCustomerPayload,
} from '../utils/customer-upsert-form';

/** Create (`/customers/new`) or edit (`/customers/edit/:id`) a customer, then open its profile. */
export function useCustomerUpsertForm() {
  const navigate = useNavigate();
  const { id = '' } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const customerQuery = useGetCustomerByIdQuery(id, { skip: !isEdit });
  const values = useMemo(
    () => (customerQuery.data ? customerToFormValues(customerQuery.data) : undefined),
    [customerQuery.data],
  );
  const form = useEntityForm({
    schema: customerUpsertSchema,
    defaultValues: EMPTY_CUSTOMER,
    values,
  });
  const [createCustomer] = useCreateCustomerCrmMutation();
  const [updateCustomer] = useUpdateCustomerCrmMutation();
  const { serverError, handleServerError, clearServerError } = useFormServerError(
    form,
    CUSTOMER_FIELD_NAMES,
    'Failed to save customer',
  );

  // As before: a customer that stops being a business is no longer credit eligible.
  const customerType = form.watch('customerType');
  useEffect(() => {
    if (customerType === BUSINESS_CUSTOMER_TYPE) return;
    if (form.getValues('creditEligible') !== 'yes') return;
    form.setValue('creditEligible', 'no', { shouldDirty: true });
  }, [customerType, form]);

  const cancel = useCallback(() => navigate('/customers'), [navigate]);

  const onSubmit = form.handleSubmit(async (formValues) => {
    clearServerError();
    const payload = toCustomerPayload(formValues);
    try {
      if (isEdit) {
        await updateCustomer({ id, ...payload }).unwrap();
        toast.success('Customer updated');
        navigate(`/customers/${id}`);
        return;
      }
      const created = await createCustomer(payload).unwrap();
      toast.success('Customer created');
      navigate(`/customers/${created.id}`);
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });

  const notFound = isEdit && !customerQuery.isFetching && !customerQuery.data;
  return {
    form,
    onSubmit,
    cancel,
    isEdit,
    serverError,
    clearServerError,
    isLoading: isEdit && customerQuery.isLoading,
    loadError: notFound ? (customerQuery.error ?? new Error('Customer not found.')) : undefined,
    retry: customerQuery.refetch,
  };
}
