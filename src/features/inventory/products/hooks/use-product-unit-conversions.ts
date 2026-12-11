import { useEffect, useMemo } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import {
  UNIT_SELECT_OPTIONS,
  type InventoryProductFormValues,
} from '../utils/inventory-product-form';

/** Unit conversion rows: units other than the base unit; rows using the base unit are dropped. */
export function useProductUnitConversions() {
  const { control, getValues } = useFormContext<InventoryProductFormValues>();
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'unitConversions' });
  const baseUnit = useWatch({ control, name: 'unitOfMeasure' });
  const options = useMemo(
    () => UNIT_SELECT_OPTIONS.filter((option) => option.value !== baseUnit),
    [baseUnit],
  );

  useEffect(() => {
    const rows = getValues('unitConversions') ?? [];
    const next = rows.filter((row) => row.unitOfMeasure !== baseUnit);
    if (next.length !== rows.length) replace(next);
  }, [baseUnit, getValues, replace]);

  const addRow = () => append({ unitOfMeasure: options[0]?.value ?? '0', factorToBase: '' });

  return { control, rows: fields, options, addRow, remove };
}
