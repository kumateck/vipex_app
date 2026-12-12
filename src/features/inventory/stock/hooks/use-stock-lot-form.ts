import { useCallback, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useCreateStockLotMutation } from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import { productUnitOptions } from '../utils/stock-form-units';
import {
  EMPTY_STOCK_LOT,
  STOCK_LOT_FIELD_NAMES,
  stockLotFields,
  stockLotFormSchema,
  stockLotProductLabel,
  toStockLotInput,
  type StockLotFormValues,
} from '../utils/stock-lot-form';
import { useProductUnitDefault } from './use-product-unit-default';
import { useStockFormLookups } from './use-stock-form-lookups';

export const STOCK_LOTS_PATH = '/inventory/stock-lots';

/** Create a stock lot (batch); opens the new lot after saving. */
export function useStockLotForm() {
  const { itemFieldOptions, productById } = useStockFormLookups({
    productLabel: stockLotProductLabel,
  });
  const form = useEntityForm({ schema: stockLotFormSchema, defaultValues: EMPTY_STOCK_LOT });
  const productId = useWatch({ control: form.control, name: 'productId' });
  const product = productById.get(productId);
  useProductUnitDefault(form, 'quantityUnitOfMeasure', product);
  const fields = useMemo(
    () => stockLotFields(itemFieldOptions, productUnitOptions(product)),
    [itemFieldOptions, product],
  );

  const [createStockLot] = useCreateStockLotMutation();
  const save = useCallback(
    (values: StockLotFormValues) =>
      createStockLot(toStockLotInput(values, productById.get(values.productId))).unwrap(),
    [createStockLot, productById],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_LOT_FIELD_NAMES,
    save,
    successMessage: 'Stock lot saved',
    fallbackMessage: 'Failed to save stock lot',
    redirectTo: (_values, result) => `${STOCK_LOTS_PATH}/view/${(result as { id: string }).id}`,
    replace: false,
  });
  return { form, fields, ...submit };
}
