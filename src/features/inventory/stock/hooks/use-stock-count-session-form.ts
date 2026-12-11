import { useCallback } from 'react';
import { useCreateStockCountSessionMutation } from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import {
  EMPTY_STOCK_COUNT_SESSION,
  STOCK_COUNT_SESSION_FIELD_NAMES,
  stockCountSessionFormSchema,
  toStockCountSessionInput,
  type StockCountSessionFormValues,
} from '../utils/stock-count-session-form';
import { useStockFormLookups } from './use-stock-form-lookups';

export const STOCK_COUNT_SESSIONS_PATH = '/inventory/stock-count-sessions';

/** Create a stock count session; opens the new session after saving. */
export function useStockCountSessionForm() {
  const { companyId, products, productsLoading, locationOptions, locationsLoading } =
    useStockFormLookups();
  const form = useEntityForm({
    schema: stockCountSessionFormSchema,
    defaultValues: EMPTY_STOCK_COUNT_SESSION,
  });

  const [createSession] = useCreateStockCountSessionMutation();
  const save = useCallback(
    (values: StockCountSessionFormValues) =>
      createSession(toStockCountSessionInput(values)).unwrap(),
    [createSession],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_COUNT_SESSION_FIELD_NAMES,
    save,
    successMessage: 'Stock count session created',
    fallbackMessage: 'Failed to create session',
    redirectTo: (_values, result) =>
      `${STOCK_COUNT_SESSIONS_PATH}/view/${(result as { id: string }).id}`,
    replace: false,
  });
  return {
    form,
    ...submit,
    companyId,
    products,
    productsLoading,
    locationOptions,
    locationsLoading,
  };
}
