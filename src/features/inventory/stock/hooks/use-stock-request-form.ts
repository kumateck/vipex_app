import { useCallback, useEffect, useMemo } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';
import { BranchType, type StockRequestType } from '@/db/schemas/enums';
import { useCreateStockRequestMutation } from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useInventoryFormSubmit } from '../../shared';
import {
  getRequestedToLocations,
  getRequesterLocations,
  toLocationOption,
} from '../components/stock-request-form/stock-request-form-helpers';
import {
  EMPTY_STOCK_REQUEST,
  STOCK_REQUEST_FIELD_NAMES,
  stockRequestFormSchema,
  stockRequestHeaderFields,
  toStockRequestInput,
  type StockRequestFormValues,
} from '../utils/stock-request-form';
import { useStockFormLookups } from './use-stock-form-lookups';

export const STOCK_REQUESTS_PATH = '/inventory/stock-requests';

/**
 * Create a stock request: location choices follow the request type and the user's branch,
 * and a chosen location that drops out of the list is cleared (as before).
 */
export function useStockRequestForm() {
  const user = useAuthStore((state) => state.user);
  const userBranchId = user?.branch?.id ?? null;
  const isHeadOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const lookups = useStockFormLookups();
  const { locations } = lookups;

  const form = useEntityForm({
    schema: stockRequestFormSchema,
    defaultValues: EMPTY_STOCK_REQUEST,
  });
  const lines = useFieldArray({ control: form.control, name: 'lines' });
  const [requestTypeValue, requesterLocationId, requestedToLocationId] = useWatch({
    control: form.control,
    name: ['requestType', 'requesterLocationId', 'requestedToLocationId'],
  });
  const requestType = Number(requestTypeValue) as StockRequestType;

  const requesterOptions = useMemo(
    () =>
      getRequesterLocations({ locations, requestType, isHeadOffice, userBranchId }).map(
        toLocationOption,
      ),
    [locations, requestType, isHeadOffice, userBranchId],
  );
  const requestedToOptions = useMemo(
    () =>
      getRequestedToLocations({
        locations,
        requestType,
        requesterLocationId,
        isHeadOffice,
        userBranchId,
      }).map(toLocationOption),
    [locations, requestType, requesterLocationId, isHeadOffice, userBranchId],
  );

  const { setValue } = form;
  useEffect(() => {
    if (requesterOptions.length === 1 && !requesterLocationId) {
      setValue('requesterLocationId', requesterOptions[0]?.value ?? '');
    }
  }, [requesterLocationId, requesterOptions, setValue]);
  useEffect(() => {
    if (requesterLocationId && !requesterOptions.some((o) => o.value === requesterLocationId)) {
      setValue('requesterLocationId', '');
    }
  }, [requesterLocationId, requesterOptions, setValue]);
  useEffect(() => {
    if (
      requestedToLocationId &&
      !requestedToOptions.some((o) => o.value === requestedToLocationId)
    ) {
      setValue('requestedToLocationId', '');
    }
  }, [requestedToLocationId, requestedToOptions, setValue]);

  const headerFields = useMemo(
    () =>
      stockRequestHeaderFields({
        requesterOptions,
        requestedToOptions,
        loading: lookups.locationsLoading,
      }),
    [lookups.locationsLoading, requestedToOptions, requesterOptions],
  );

  const [createStockRequest] = useCreateStockRequestMutation();
  const { productById } = lookups;
  const save = useCallback(
    (values: StockRequestFormValues) =>
      createStockRequest(toStockRequestInput(values, productById)).unwrap(),
    [createStockRequest, productById],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_REQUEST_FIELD_NAMES,
    save,
    successMessage: 'Stock request created successfully',
    redirectTo: STOCK_REQUESTS_PATH,
  });

  return { form, lines, headerFields, lookups, ...submit };
}
