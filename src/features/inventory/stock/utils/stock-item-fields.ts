import type { FieldValues, FieldPath } from 'react-hook-form';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';

export interface StockItemFieldOptions {
  productOptions: SelectOption[];
  productsLoading?: boolean;
  locationOptions: SelectOption[];
  locationsLoading?: boolean;
}

/** Product and location selects shared by the stock create forms. */
export function stockItemFields<TValues extends FieldValues>(
  { productOptions, productsLoading, locationOptions, locationsLoading }: StockItemFieldOptions,
  names: { product: FieldPath<TValues>; location: FieldPath<TValues> } = {
    product: 'productId' as FieldPath<TValues>,
    location: 'locationId' as FieldPath<TValues>,
  },
): FormFieldConfig<TValues>[] {
  return [
    {
      type: 'select',
      name: names.product,
      label: 'Product',
      placeholder: 'Select product',
      options: productOptions,
      loading: productsLoading,
      searchable: true,
      required: true,
    },
    {
      type: 'select',
      name: names.location,
      label: 'Location',
      placeholder: 'Select location',
      options: locationOptions,
      loading: locationsLoading,
      searchable: true,
      required: true,
    },
  ];
}

/** Quantity unit select; its options follow the chosen product. */
export function quantityUnitField<TValues extends FieldValues>(
  name: FieldPath<TValues>,
  options: SelectOption[],
  label = 'Quantity Unit',
): FormFieldConfig<TValues> {
  return { type: 'select', name, label, placeholder: 'Select unit', options, searchable: true };
}
