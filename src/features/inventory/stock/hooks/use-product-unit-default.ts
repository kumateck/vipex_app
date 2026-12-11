import { useEffect } from 'react';
import type { FieldPath, FieldValues, PathValue, UseFormReturn } from 'react-hook-form';
import type { ProductUnits } from '../utils/stock-form-units';

/** When a product is chosen, the quantity unit starts at the product's base unit (as before). */
export function useProductUnitDefault<TValues extends FieldValues>(
  form: Pick<UseFormReturn<TValues>, 'setValue'>,
  unitField: FieldPath<TValues>,
  product: ProductUnits | undefined,
) {
  const { setValue } = form;
  useEffect(() => {
    if (!product) return;
    setValue(unitField, String(product.unitOfMeasure) as PathValue<TValues, FieldPath<TValues>>);
  }, [product, setValue, unitField]);
}
