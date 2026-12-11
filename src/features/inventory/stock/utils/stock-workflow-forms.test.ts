import { describe, expect, it } from 'bun:test';
import { StockRequestType } from '@/db/schemas/enums';
import {
  emptyReceiptAcknowledgement,
  receiptAcknowledgementFormSchema,
  receiptQuantities,
  receiptUnitOptions,
  receiptValidationMessage,
  REQUEST_RECEIPT_MESSAGES,
  TRANSFER_RECEIPT_MESSAGES,
} from './receipt-acknowledgement-form';
import {
  toRequestLineAcknowledgeBody,
  toTransferReceiptBody,
} from './receipt-acknowledgement-body';
import {
  emptyStockRequestFulfill,
  fulfillBaseQuantity,
  stockRequestFulfillFormSchema,
  toStockRequestFulfillBody,
} from './stock-request-fulfill-form';
import {
  EMPTY_STOCK_REQUEST,
  stockRequestFormSchema,
  toStockRequestInput,
} from './stock-request-form';

/** Piece is the base unit (0); a box (1) holds 12 pieces. */
const rows = [
  { unitOfMeasure: 0, factorToBase: 1 },
  { unitOfMeasure: 1, factorToBase: 12 },
];
const product = {
  unitOfMeasure: 0,
  unitConversions: [
    { unitOfMeasure: 1, factorToBase: '12' },
    { unitOfMeasure: 0, factorToBase: '1' },
  ],
};

/** First message per field: the one the form shows. */
const issues = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries(
    (result.error?.issues ?? []).toReversed().map((issue) => [issue.path.join('.'), issue.message]),
  );

describe('receipt acknowledgement', () => {
  const partial = {
    ...emptyReceiptAcknowledgement(0),
    receiveMode: 'partial' as const,
    partialReceivedQuantity: '2',
    partialQuantityUnitOfMeasure: '1',
    damagedQuantity: '3',
    missingQuantity: '1',
    notes: 'Box torn',
  };

  it('works out received, damaged, missing and net in base units', () => {
    expect(receiptQuantities(partial, 30, 0, rows)).toEqual({
      receivedBase: 24,
      damagedBase: 3,
      missingBase: 1,
      netBase: 20,
      remainingBase: 6,
    });
    expect(receiptQuantities(emptyReceiptAcknowledgement(0), 30, 0, rows).receivedBase).toBe(30);
  });

  it('sends the transfer body as before', () => {
    const values = receiptAcknowledgementFormSchema.parse(partial);
    expect(toTransferReceiptBody(values, receiptQuantities(values, 30, 0, rows))).toEqual({
      acceptedQuantity: '20',
      damagedQuantity: '3',
      missingQuantity: '1',
      notes: 'Box torn',
    });
    const full = emptyReceiptAcknowledgement(0);
    expect(toTransferReceiptBody(full, receiptQuantities(full, 30, 0, rows))).toEqual({
      acceptedQuantity: '30',
      damagedQuantity: undefined,
      missingQuantity: undefined,
      notes: undefined,
    });
  });

  it('adds the variance to the request line notes', () => {
    const values = receiptAcknowledgementFormSchema.parse(partial);
    const body = toRequestLineAcknowledgeBody(
      'line-1',
      values,
      receiptQuantities(values, 30, 0, rows),
      rows,
    );
    expect(body.lineId).toBe('line-1');
    expect(body.acknowledgedQuantity).toBe('20');
    expect(body.notes?.startsWith('Box torn\nVariance: damaged ')).toBe(true);
    const full = emptyReceiptAcknowledgement(0);
    expect(
      toRequestLineAcknowledgeBody('l', full, receiptQuantities(full, 5, 0, rows), rows),
    ).toEqual({ lineId: 'l', acknowledgedQuantity: '5', notes: undefined });
  });

  it('keeps the pre-save checks and their wording', () => {
    const q = (values: Partial<typeof partial>, pending: number) =>
      receiptQuantities({ ...partial, ...values }, pending, 0, rows);
    expect(receiptValidationMessage(q({}, 0), 0, TRANSFER_RECEIPT_MESSAGES)).toBe(
      'No fulfilled quantity pending receipt acknowledgement',
    );
    expect(receiptValidationMessage(q({}, 10), 10, REQUEST_RECEIPT_MESSAGES)).toBe(
      'Received quantity exceeds pending acknowledgement quantity',
    );
    expect(
      receiptValidationMessage(q({ damagedQuantity: '30' }, 30), 30, TRANSFER_RECEIPT_MESSAGES),
    ).toBe('Damaged + missing cannot exceed received quantity');
    expect(
      receiptValidationMessage(
        q({ damagedQuantity: '23', missingQuantity: '1' }, 30),
        30,
        REQUEST_RECEIPT_MESSAGES,
      ),
    ).toBe('Acknowledged quantity after deductions must be greater than zero');
    expect(receiptValidationMessage(q({}, 30), 30, TRANSFER_RECEIPT_MESSAGES)).toBeUndefined();
  });

  it('requires a partial quantity and whole numbers', () => {
    expect(
      issues(
        receiptAcknowledgementFormSchema.safeParse({
          ...partial,
          partialReceivedQuantity: '',
          damagedQuantity: '1.5',
        }),
      ),
    ).toEqual({
      damagedQuantity: 'Must be a non-negative whole number',
      partialReceivedQuantity: 'Partial received quantity must be greater than zero',
    });
  });

  it('lists units smallest first, or the base unit alone', () => {
    expect(receiptUnitOptions([...rows].reverse(), 0).map((o) => o.value)).toEqual(['0', '1']);
    expect(receiptUnitOptions([], 1).map((o) => o.value)).toEqual(['1']);
  });
});

describe('stock request fulfil', () => {
  it('sends the base quantity from the request source location', () => {
    const values = stockRequestFulfillFormSchema.parse({
      ...emptyStockRequestFulfill(product),
      fulfillQuantity: '2',
      fulfillQuantityUnitOfMeasure: '1',
    });
    const fulfillBase = fulfillBaseQuantity(
      values.fulfillQuantity,
      values.fulfillQuantityUnitOfMeasure,
      product,
      rows,
    );
    expect(
      toStockRequestFulfillBody(values, { lineId: 'l1', fromLocationId: 's1', fulfillBase }),
    ).toEqual({
      lineId: 'l1',
      fromLocationId: 's1',
      fulfillQuantity: '24',
      notes: '',
    });
    expect(fulfillBaseQuantity('', '1', product, rows)).toBe(0);
  });

  it('requires a positive whole quantity', () => {
    expect(
      issues(stockRequestFulfillFormSchema.safeParse(emptyStockRequestFulfill(product))),
    ).toEqual({
      fulfillQuantity: 'Must be a whole number',
    });
  });
});

describe('stock request create', () => {
  it('sends numbers, the submit flag and base line quantities', () => {
    const values = stockRequestFormSchema.parse({
      ...EMPTY_STOCK_REQUEST,
      requesterLocationId: 'r1',
      requestedToLocationId: 's1',
      submit: 'draft',
      lines: [{ productId: 'p1', quantityUnitOfMeasure: 1, requestedQuantity: '3', notes: '' }],
    });
    expect(toStockRequestInput(values, new Map([['p1', product]]))).toEqual({
      requesterLocationId: 'r1',
      requestedToLocationId: 's1',
      requestType: StockRequestType.INTER_BRANCH,
      notes: '',
      submit: false,
      lines: [{ productId: 'p1', requestedQuantity: '36', notes: '' }],
    });
  });

  it('requires the requester location and each line', () => {
    expect(issues(stockRequestFormSchema.safeParse(EMPTY_STOCK_REQUEST))).toEqual({
      requesterLocationId: 'Required',
      'lines.0.productId': 'Required',
      'lines.0.requestedQuantity': 'Must be a whole number',
    });
  });
});
