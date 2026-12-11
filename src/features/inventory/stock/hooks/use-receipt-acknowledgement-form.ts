import { useCallback, useEffect, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import type { ConversionRow } from '../utils/stock-form-units';
import {
  emptyReceiptAcknowledgement,
  RECEIPT_ACKNOWLEDGEMENT_FIELD_NAMES,
  RECEIPT_UNIT_FIELD_NAMES,
  receiptAcknowledgementFormSchema,
  receiptQuantities,
  receiptUnitOptions,
  receiptValidationMessage,
  type ReceiptAcknowledgementFormValues,
  type ReceiptMessages,
  type ReceiptQuantities,
} from '../utils/receipt-acknowledgement-form';

interface ReceiptAcknowledgementFormOptions {
  baseUnitOfMeasure: number;
  conversionRows: ConversionRow[];
  pendingAckBase: number;
  messages: ReceiptMessages;
  save: (
    values: ReceiptAcknowledgementFormValues,
    quantities: ReceiptQuantities,
  ) => Promise<unknown>;
  successMessage: string;
  redirectTo: string;
}

/**
 * Receipt acknowledgement form (transfer receive, request line acknowledge): live base-unit
 * figures for the summary, the pre-save quantity checks as toasts, and the save.
 */
export function useReceiptAcknowledgementForm({
  baseUnitOfMeasure,
  conversionRows,
  pendingAckBase,
  messages,
  save,
  successMessage,
  redirectTo,
}: ReceiptAcknowledgementFormOptions) {
  const form = useEntityForm({
    schema: receiptAcknowledgementFormSchema,
    defaultValues: emptyReceiptAcknowledgement(baseUnitOfMeasure),
  });
  const { setValue } = form;
  useEffect(() => {
    for (const name of RECEIPT_UNIT_FIELD_NAMES) setValue(name, String(baseUnitOfMeasure));
  }, [baseUnitOfMeasure, setValue]);

  const values = useWatch({ control: form.control }) as Partial<ReceiptAcknowledgementFormValues>;
  const quantities = receiptQuantities(values, pendingAckBase, baseUnitOfMeasure, conversionRows);
  const unitOptions = useMemo(
    () => receiptUnitOptions(conversionRows, baseUnitOfMeasure),
    [baseUnitOfMeasure, conversionRows],
  );

  const quantitiesOf = useCallback(
    (submitted: ReceiptAcknowledgementFormValues) =>
      receiptQuantities(submitted, pendingAckBase, baseUnitOfMeasure, conversionRows),
    [baseUnitOfMeasure, conversionRows, pendingAckBase],
  );
  const validate = useCallback(
    (submitted: ReceiptAcknowledgementFormValues) =>
      receiptValidationMessage(quantitiesOf(submitted), pendingAckBase, messages),
    [messages, pendingAckBase, quantitiesOf],
  );
  const saveValues = useCallback(
    (submitted: ReceiptAcknowledgementFormValues) => save(submitted, quantitiesOf(submitted)),
    [quantitiesOf, save],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: RECEIPT_ACKNOWLEDGEMENT_FIELD_NAMES,
    save: saveValues,
    validate,
    successMessage,
    redirectTo,
  });
  return { form, quantities, unitOptions, ...submit };
}
