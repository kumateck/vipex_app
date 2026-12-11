import { useCallback } from 'react';
import { useUpdateStockTransferMutation } from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import {
  STOCK_TRANSFER_STATUS_FIELD_NAMES,
  stockTransferStatusDefaults,
  stockTransferStatusFormSchema,
  toStockTransferUpdateInput,
  type StockTransferStatusFormValues,
} from '../utils/stock-transfer-status-form';

export const STOCK_TRANSFERS_PATH = '/inventory/stock-transfers';

/** Dispatch / fulfil a transfer: record a fulfilled quantity and/or set the status. */
export function useStockTransferStatusForm(transferId: string, status: number | undefined) {
  const form = useEntityForm({
    schema: stockTransferStatusFormSchema,
    defaultValues: stockTransferStatusDefaults(status),
  });
  const [updateTransfer] = useUpdateStockTransferMutation();
  const save = useCallback(
    (values: StockTransferStatusFormValues) =>
      updateTransfer({ id: transferId, body: toStockTransferUpdateInput(values) }).unwrap(),
    [transferId, updateTransfer],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_TRANSFER_STATUS_FIELD_NAMES,
    save,
    successMessage: 'Stock transfer updated successfully',
    redirectTo: STOCK_TRANSFERS_PATH,
  });
  return { form, ...submit };
}
