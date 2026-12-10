import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import {
  useCreateProcurementSupplierQuoteMutation,
  useListProcurementDemandsQuery,
  useListProcurementSupplierOptionsQuery,
} from '../api/procurement.api';
import {
  EMPTY_SUPPLIER_QUOTE,
  supplierQuoteFields,
  supplierQuoteFormSchema,
  toSupplierQuotePayload,
} from '../utils/supplier-quote-form';

const LIST_PATH = '/procurement/supplier-quotes';
/** Approved demands (status 4), as the page always listed them. */
const APPROVED_DEMANDS = { page: 1, pageSize: 200, filters: { status: 4 } };

/** Record a supplier's quote against an approved demand. */
export function useSupplierQuoteForm() {
  const navigate = useNavigate();
  const demandsQuery = useListProcurementDemandsQuery(APPROVED_DEMANDS);
  const suppliersQuery = useListProcurementSupplierOptionsQuery();
  const form = useEntityForm({
    schema: supplierQuoteFormSchema,
    defaultValues: EMPTY_SUPPLIER_QUOTE,
  });
  const fields = useMemo(
    () =>
      supplierQuoteFields(demandsQuery.data?.data ?? [], suppliersQuery.data ?? [], {
        demands: demandsQuery.isLoading,
        suppliers: suppliersQuery.isLoading,
      }),
    [demandsQuery.data, demandsQuery.isLoading, suppliersQuery.data, suppliersQuery.isLoading],
  );
  const fieldNames = useMemo(() => fields.map((field) => field.name), [fields]);
  const [createQuote] = useCreateProcurementSupplierQuoteMutation();
  const { serverError, handleServerError, clearServerError } = useFormServerError(
    form,
    fieldNames,
    'Failed to create quote',
  );

  const backToList = useCallback(() => navigate(LIST_PATH), [navigate]);

  const onSubmit = form.handleSubmit(async (values) => {
    clearServerError();
    try {
      await createQuote(toSupplierQuotePayload(values)).unwrap();
      toast.success('Supplier quote created');
      backToList();
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });

  return { form, fields, onSubmit, backToList, serverError, clearServerError };
}
