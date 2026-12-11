import { z } from 'zod';
import { StockRequestType } from '@/db/schemas/enums';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import { convertToBaseUnits } from '@/shared/inventory/unit-conversion';
import {
  createStockRequestSchema,
  type CreateStockRequestFormValues,
} from '../schemas/stock-forms.schema';
import { productConversionRows, type ProductUnits } from './stock-form-units';

/** `createStockRequestSchema` with the request type and mode held as select strings. */
export const stockRequestFormSchema = createStockRequestSchema.extend({
  requestType: z.string(),
  submit: z.string(),
});

export type StockRequestFormValues = z.input<typeof stockRequestFormSchema>;
export type StockRequestLineValues = StockRequestFormValues['lines'][number];

export const EMPTY_STOCK_REQUEST_LINE: StockRequestLineValues = {
  productId: '',
  quantityUnitOfMeasure: 0,
  requestedQuantity: '',
  notes: '',
};

export const EMPTY_STOCK_REQUEST: StockRequestFormValues = {
  requesterLocationId: '',
  requestedToLocationId: '',
  requestType: String(StockRequestType.INTER_BRANCH),
  notes: '',
  submit: 'submit',
  lines: [EMPTY_STOCK_REQUEST_LINE],
};

export const STOCK_REQUEST_FIELD_NAMES = [
  'requesterLocationId',
  'requestedToLocationId',
  'requestType',
  'notes',
  'submit',
  'lines',
] as const;

/** Body of `POST /stock-requests`: each line's quantity converted to base units. */
export function toStockRequestInput(
  values: StockRequestFormValues,
  productById: ReadonlyMap<string, ProductUnits>,
): CreateStockRequestFormValues {
  return {
    requesterLocationId: values.requesterLocationId,
    requestedToLocationId: values.requestedToLocationId,
    requestType: Number(values.requestType),
    notes: values.notes,
    submit: values.submit === 'submit',
    lines: values.lines.map((line) => {
      const product = productById.get(line.productId);
      const sourceUnit = line.quantityUnitOfMeasure ?? product?.unitOfMeasure ?? 0;
      const requestedBase = convertToBaseUnits(
        Number.parseFloat(line.requestedQuantity),
        sourceUnit,
        productConversionRows(product),
      );
      return {
        productId: line.productId,
        requestedQuantity: String(requestedBase),
        notes: line.notes,
      };
    }),
  };
}

const REQUEST_TYPE_OPTIONS: SelectOption[] = [
  { value: String(StockRequestType.INTER_BRANCH), label: 'Inter branch' },
  { value: String(StockRequestType.INTRA_BRANCH), label: 'Intra branch' },
];

const REQUEST_MODE_OPTIONS: SelectOption[] = [
  { value: 'submit', label: 'Submit now' },
  { value: 'draft', label: 'Save as draft' },
];

type Field = FormFieldConfig<StockRequestFormValues>;

/** Request type and the two locations, above the lines. */
export function stockRequestHeaderFields(input: {
  requesterOptions: SelectOption[];
  requestedToOptions: SelectOption[];
  loading: boolean;
}): Field[] {
  return [
    {
      type: 'select',
      name: 'requestType',
      label: 'Request type',
      options: REQUEST_TYPE_OPTIONS,
      placeholder: 'Select request type',
    },
    {
      type: 'select',
      name: 'requesterLocationId',
      label: 'Requester location',
      options: input.requesterOptions,
      placeholder: 'Select location',
      loading: input.loading,
      searchable: true,
    },
    {
      type: 'select',
      name: 'requestedToLocationId',
      label: 'Requested to location',
      options: input.requestedToOptions,
      placeholder: 'Select source',
      loading: input.loading,
      searchable: true,
    },
  ];
}

/** Notes and the submit / draft choice, below the lines. */
export const STOCK_REQUEST_FOOTER_FIELDS: Field[] = [
  {
    type: 'textarea',
    name: 'notes',
    label: 'Notes (optional)',
    placeholder: 'Optional request notes',
  },
  {
    type: 'select',
    name: 'submit',
    label: 'Request mode',
    options: REQUEST_MODE_OPTIONS,
    placeholder: 'Select mode',
  },
];
