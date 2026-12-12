import type { SelectOption } from '@/shared/forms';
import { convertToBaseUnits } from '@/shared/inventory/unit-conversion';
import { UNIT_OF_MEASURE_OPTIONS } from '@/features/inventory/products/components/inventory-product-columns';

/** The product fields the stock forms use for unit conversion. */
export interface ProductUnits {
  unitOfMeasure: number;
  unitConversions?: { unitOfMeasure: number; factorToBase: string }[];
}

export interface ConversionRow {
  unitOfMeasure: number;
  factorToBase: number;
}

/** Numeric `{ value, label }` options as select options (select values are strings). */
export function toSelectOptions(
  options: readonly { value: number | string; label: string }[],
): SelectOption[] {
  return options.map((option) => ({ value: String(option.value), label: option.label }));
}

/** A product's conversions; a product without any converts 1:1 in its base unit. */
export function productConversionRows(product: ProductUnits | undefined): ConversionRow[] {
  const conversions = product?.unitConversions ?? [
    { unitOfMeasure: product?.unitOfMeasure ?? 0, factorToBase: '1' },
  ];
  return conversions.map((item) => ({
    unitOfMeasure: item.unitOfMeasure,
    factorToBase: Number.parseInt(item.factorToBase, 10),
  }));
}

/** Units the product can be counted in, smallest first; every unit while no product is chosen. */
export function productUnitOptions(product: ProductUnits | undefined): SelectOption[] {
  if (!product) return toSelectOptions(UNIT_OF_MEASURE_OPTIONS);
  const conversions = product.unitConversions ?? [
    { unitOfMeasure: product.unitOfMeasure, factorToBase: '1' },
  ];
  return [...conversions]
    .sort((a, b) => Number.parseInt(a.factorToBase, 10) - Number.parseInt(b.factorToBase, 10))
    .map((item) => UNIT_OF_MEASURE_OPTIONS.find((option) => option.value === item.unitOfMeasure))
    .filter((item): item is (typeof UNIT_OF_MEASURE_OPTIONS)[number] => Boolean(item))
    .map((option) => ({ value: String(option.value), label: option.label }));
}

/** Units from ready conversion rows (smallest first), falling back to the base unit. */
export function conversionUnitOptions(
  conversionRows: readonly ConversionRow[],
  baseUnitOfMeasure: number,
): SelectOption[] {
  const rows = conversionRows.length
    ? conversionRows
    : [{ unitOfMeasure: baseUnitOfMeasure, factorToBase: 1 }];
  return [...rows]
    .sort((a, b) => a.factorToBase - b.factorToBase)
    .map((item) => UNIT_OF_MEASURE_OPTIONS.find((option) => option.value === item.unitOfMeasure))
    .filter((item): item is (typeof UNIT_OF_MEASURE_OPTIONS)[number] => Boolean(item))
    .map((option) => ({ value: String(option.value), label: option.label }));
}

/** Quantity in base units, the same conversion the stock forms used before the form builder. */
export function toBaseQuantity(
  product: ProductUnits | undefined,
  quantity: number,
  unitOfMeasure: number | undefined,
): number {
  return convertToBaseUnits(
    quantity,
    unitOfMeasure ?? product?.unitOfMeasure ?? 0,
    productConversionRows(product),
  );
}

/** Select value (string) to the unit number the API expects; blank keeps it undefined. */
export function unitFromSelect(value: string | undefined): number | undefined {
  return value === undefined || value === '' ? undefined : Number(value);
}
