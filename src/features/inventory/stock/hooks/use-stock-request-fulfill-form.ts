import { useCallback, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import {
  useFulfillStockRequestLineMutation,
  useGetStockRequestLineAllocationQuery,
  useGetStockRequestQuery,
} from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { useEntityForm } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useInventoryFormSubmit } from '../../shared';
import { productConversionRows } from '../utils/stock-form-units';
import {
  emptyStockRequestFulfill,
  EXCEEDS_AVAILABLE_MESSAGE,
  fulfillBaseQuantity,
  fulfillUnitOptions,
  STOCK_REQUEST_FULFILL_FIELD_NAMES,
  stockRequestFulfillFormSchema,
  toStockRequestFulfillBody,
  type StockRequestFulfillFormValues,
} from '../utils/stock-request-fulfill-form';

/** Fulfil one request line from the request's source location, within what it has available. */
export function useStockRequestFulfillForm(requestId: string, lineId: string) {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const requestQuery = useGetStockRequestQuery(requestId, { skip: !requestId });
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: allocation } = useGetStockRequestLineAllocationQuery(
    { requestId, lineId },
    { skip: !requestId || !lineId },
  );

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product] as const)),
    [products],
  );
  const locationNameById = useMemo(
    () => new Map(locations.map((location) => [location.id, location.name] as const)),
    [locations],
  );

  const request = requestQuery.data;
  const line = request?.lines?.find((row) => row.id === lineId);
  const product = line ? productById.get(line.productId) : undefined;
  const conversions = useMemo(() => productConversionRows(product), [product]);
  const unitOptions = useMemo(() => fulfillUnitOptions(product), [product]);
  const remaining = line
    ? Math.max(0, Number(line.requestedQuantity) - Number(line.fulfilledQuantity))
    : 0;
  const sourceLocationId = request?.requestedToLocationId ?? '';
  const selectedCandidate = (allocation?.candidates ?? []).find(
    (candidate) => candidate.locationId === sourceLocationId,
  );
  const availableAtSource = Number(selectedCandidate?.availableQuantity ?? 0);
  const maxFulfillableNow = Math.max(0, Math.min(remaining, availableAtSource));

  const form = useEntityForm({
    schema: stockRequestFulfillFormSchema,
    defaultValues: emptyStockRequestFulfill(product),
  });
  const [enteredQuantity, selectedUnit] = useWatch({
    control: form.control,
    name: ['fulfillQuantity', 'fulfillQuantityUnitOfMeasure'],
  });
  const exceedsAvailable =
    fulfillBaseQuantity(enteredQuantity, selectedUnit, product, conversions) > maxFulfillableNow;

  const [fulfillLine] = useFulfillStockRequestLineMutation();
  const baseOf = useCallback(
    (values: StockRequestFulfillFormValues) =>
      fulfillBaseQuantity(
        values.fulfillQuantity,
        values.fulfillQuantityUnitOfMeasure,
        product,
        conversions,
      ),
    [conversions, product],
  );
  const validate = useCallback(
    (values: StockRequestFulfillFormValues) =>
      baseOf(values) > maxFulfillableNow ? EXCEEDS_AVAILABLE_MESSAGE : undefined,
    [baseOf, maxFulfillableNow],
  );
  const save = useCallback(
    (values: StockRequestFulfillFormValues) =>
      fulfillLine({
        requestId,
        body: toStockRequestFulfillBody(values, {
          lineId,
          fromLocationId: sourceLocationId,
          fulfillBase: baseOf(values),
        }),
      }).unwrap(),
    [baseOf, fulfillLine, lineId, requestId, sourceLocationId],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_REQUEST_FULFILL_FIELD_NAMES,
    save,
    validate,
    successMessage: 'Stock request line fulfilled successfully',
    redirectTo: `/inventory/stock-requests/issue/${requestId}`,
  });

  return {
    form,
    ...submit,
    requestQuery,
    request,
    line,
    product,
    conversions,
    unitOptions,
    remaining,
    allocation,
    locationNameById,
    sourceLocationId,
    availableAtSource,
    maxFulfillableNow,
    exceedsAvailable,
  };
}
