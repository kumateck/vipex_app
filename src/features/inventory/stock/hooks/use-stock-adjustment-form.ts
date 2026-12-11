import { useCallback, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useCreateStockAdjustmentMutation } from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import {
  EMPTY_STOCK_ADJUSTMENT,
  STOCK_ADJUSTMENT_FIELD_NAMES,
  stockAdjustmentFields,
  stockAdjustmentFormSchema,
  toStockAdjustmentInput,
  type StockAdjustmentFormValues,
} from '../utils/stock-adjustment-form';
import { productUnitOptions } from '../utils/stock-form-units';
import { useProductUnitDefault } from './use-product-unit-default';
import { useStockFormLookups } from './use-stock-form-lookups';

export const STOCK_ADJUSTMENTS_PATH = '/inventory/stock-adjustments';

/** Create a stock adjustment; the signed change is sent in base units. */
export function useStockAdjustmentForm() {
  const { itemFieldOptions, productById } = useStockFormLookups();
  const form = useEntityForm({
    schema: stockAdjustmentFormSchema,
    defaultValues: EMPTY_STOCK_ADJUSTMENT,
  });
  const productId = useWatch({ control: form.control, name: 'productId' });
  const product = productById.get(productId);
  useProductUnitDefault(form, 'quantityUnitOfMeasure', product);
  const fields = useMemo(
    () => stockAdjustmentFields(itemFieldOptions, productUnitOptions(product)),
    [itemFieldOptions, product],
  );

  const [createAdjustment] = useCreateStockAdjustmentMutation();
  const save = useCallback(
    (values: StockAdjustmentFormValues) =>
      createAdjustment(toStockAdjustmentInput(values, productById.get(values.productId))).unwrap(),
    [createAdjustment, productById],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_ADJUSTMENT_FIELD_NAMES,
    save,
    successMessage: 'Stock adjustment created successfully',
    redirectTo: STOCK_ADJUSTMENTS_PATH,
  });
  return { form, fields, ...submit };
}
