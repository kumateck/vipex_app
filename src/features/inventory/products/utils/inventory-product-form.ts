import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import { UNIT_OF_MEASURE_OPTIONS } from '../components/inventory-product-columns';
import {
  createInventoryProductSchema,
  editInventoryProductSchema,
} from '../schemas/inventory-product-form.schema';
import type {
  InventoryProduct,
  InventoryProductMutationInput,
} from '../types/inventory-product.types';

/** "Uncategorized" option; Radix selects cannot hold an empty value. It is sent as `''`. */
export const UNCATEGORIZED_VALUE = '__uncategorized__';

/** Select values are strings; the product schema (same rules and messages) checks the numbers. */
const productFormInput = z.object({
  categoryId: z.string(),
  sku: z.string(),
  name: z.string(),
  description: z.string(),
  unitOfMeasure: z.string(),
  isRecoverable: z.enum(['no', 'yes']),
  unitConversions: z.array(z.object({ unitOfMeasure: z.string(), factorToBase: z.string() })),
  minStockLevel: z.string(),
});

export type InventoryProductFormValues = z.input<typeof productFormInput>;

const toSchemaInput = (
  values: InventoryProductFormValues,
): z.input<typeof createInventoryProductSchema> => ({
  ...values,
  categoryId: values.categoryId === UNCATEGORIZED_VALUE ? '' : values.categoryId,
  unitOfMeasure: Number(values.unitOfMeasure),
  isRecoverable: values.isRecoverable === 'yes',
  unitConversions: values.unitConversions.map((row) => ({
    unitOfMeasure: Number(row.unitOfMeasure),
    factorToBase: row.factorToBase,
  })),
});

const createFormSchema = productFormInput
  .transform(toSchemaInput)
  .pipe(createInventoryProductSchema);
const editFormSchema = productFormInput
  .transform((values): z.input<typeof editInventoryProductSchema> => toSchemaInput(values))
  .pipe(editInventoryProductSchema);

/** Parsed values: the create output is the edit output with a required SKU. */
export type InventoryProductFormOutput = z.output<typeof editInventoryProductSchema>;

export function inventoryProductFormSchema(
  mode: 'create' | 'edit',
): z.ZodType<InventoryProductFormOutput, InventoryProductFormValues> {
  return mode === 'create' ? createFormSchema : editFormSchema;
}

export const UNIT_SELECT_OPTIONS: SelectOption[] = UNIT_OF_MEASURE_OPTIONS.map((option) => ({
  value: String(option.value),
  label: option.label,
}));

export const EMPTY_INVENTORY_PRODUCT: InventoryProductFormValues = {
  categoryId: UNCATEGORIZED_VALUE,
  sku: '',
  name: '',
  description: '',
  unitOfMeasure: '0',
  isRecoverable: 'no',
  unitConversions: [],
  minStockLevel: '',
};

type ProductField = FormFieldConfig<InventoryProductFormValues>;

/** Fields above the unit conversion rows. */
export function inventoryProductMainFields(
  mode: 'create' | 'edit',
  categoryOptions: SelectOption[],
  categoriesLoading: boolean,
): ProductField[] {
  const fields: ProductField[] = [
    {
      type: 'select',
      name: 'categoryId',
      label: 'Category',
      placeholder: 'Select category',
      options: [{ value: UNCATEGORIZED_VALUE, label: 'Uncategorized' }, ...categoryOptions],
      loading: categoriesLoading,
      searchable: true,
    },
  ];
  if (mode === 'create') {
    fields.push({
      type: 'text',
      name: 'sku',
      label: 'SKU',
      placeholder: 'Stock keeping unit',
      required: true,
    });
  }
  fields.push(
    { type: 'text', name: 'name', label: 'Name', placeholder: 'Product name', required: true },
    {
      type: 'select',
      name: 'unitOfMeasure',
      label: 'Unit of measure',
      placeholder: 'Select unit',
      options: UNIT_SELECT_OPTIONS,
      searchable: true,
    },
    {
      type: 'select',
      name: 'isRecoverable',
      label: 'Recoverable item',
      placeholder: 'Select recoverability',
      options: [
        { value: 'no', label: 'No (consumable)' },
        { value: 'yes', label: 'Yes (recoverable)' },
      ],
    },
  );
  return fields;
}

/** Fields below the unit conversion rows. */
export const INVENTORY_PRODUCT_TRAILING_FIELDS: ProductField[] = [
  {
    type: 'text',
    name: 'minStockLevel',
    label: 'Minimum stock level',
    placeholder: 'Optional (e.g. 10)',
  },
  { type: 'text', name: 'description', label: 'Description', placeholder: 'Optional' },
];

export const INVENTORY_PRODUCT_FIELD_NAMES = [
  'categoryId',
  'sku',
  'name',
  'description',
  'unitOfMeasure',
  'isRecoverable',
  'unitConversions',
  'minStockLevel',
] as const;

export function inventoryProductToFormValues(
  product: Partial<InventoryProduct>,
): InventoryProductFormValues {
  return {
    categoryId: product.categoryId || UNCATEGORIZED_VALUE,
    sku: '',
    name: product.name ?? '',
    description: product.description ?? '',
    unitOfMeasure: String(product.unitOfMeasure ?? 0),
    isRecoverable: product.isRecoverable ? 'yes' : 'no',
    unitConversions: (product.unitConversions ?? [])
      .filter((conversion) => conversion.factorToBase !== '1')
      .map((conversion) => ({
        unitOfMeasure: String(conversion.unitOfMeasure),
        factorToBase: conversion.factorToBase,
      })),
    minStockLevel: product.minStockLevel ?? '',
  };
}

/** Same mutation input as before the form builder (SKU only on create). */
export function toInventoryProductMutationInput(
  mode: 'create' | 'edit',
  values: InventoryProductFormOutput,
): InventoryProductMutationInput {
  const common = {
    categoryId: values.categoryId ?? '',
    name: values.name,
    description: values.description ?? '',
    unitOfMeasure: values.unitOfMeasure,
    isRecoverable: values.isRecoverable,
    unitConversions: values.unitConversions,
    minStockLevel: values.minStockLevel ?? '',
  };
  if (mode === 'create') {
    const { categoryId, ...rest } = common;
    return { categoryId, sku: values.sku ?? '', ...rest };
  }
  return common;
}
