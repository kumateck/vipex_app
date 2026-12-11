import { useCallback, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useCreateStockMovementMutation } from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import {
  EMPTY_STOCK_MOVEMENT,
  STOCK_MOVEMENT_FIELD_NAMES,
  stockMovementFields,
  stockMovementFormSchema,
  toStockMovementInput,
  type StockMovementFormValues,
} from '../utils/stock-movement-form';
import { productUnitOptions } from '../utils/stock-form-units';
import { useProductUnitDefault } from './use-product-unit-default';
import { useStockFormLookups } from './use-stock-form-lookups';

export const STOCK_MOVEMENTS_PATH = '/inventory/stock-movements';

/** Create a stock movement; the quantity is sent in base units. */
export function useStockMovementForm() {
  const { itemFieldOptions, productById } = useStockFormLookups();
  const form = useEntityForm({
    schema: stockMovementFormSchema,
    defaultValues: EMPTY_STOCK_MOVEMENT,
  });
  const productId = useWatch({ control: form.control, name: 'productId' });
  const product = productById.get(productId);
  useProductUnitDefault(form, 'quantityUnitOfMeasure', product);
  const fields = useMemo(
    () => stockMovementFields(itemFieldOptions, productUnitOptions(product)),
    [itemFieldOptions, product],
  );

  const [createMovement] = useCreateStockMovementMutation();
  const save = useCallback(
    (values: StockMovementFormValues) =>
      createMovement(toStockMovementInput(values, productById.get(values.productId))).unwrap(),
    [createMovement, productById],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_MOVEMENT_FIELD_NAMES,
    save,
    successMessage: 'Stock movement created successfully',
    redirectTo: STOCK_MOVEMENTS_PATH,
  });
  return { form, fields, ...submit };
}
