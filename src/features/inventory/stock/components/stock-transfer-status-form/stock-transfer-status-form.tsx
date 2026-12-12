import type { ReactNode } from 'react';
import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { FormSection } from '@/shared/layout';
import { InventoryFieldList, InventoryFormPage } from '../../../shared';
import {
  STOCK_TRANSFERS_PATH,
  useStockTransferStatusForm,
} from '../../hooks/use-stock-transfer-status-form';
import type { StockTransfer } from '../../types/inventory-stock.types';
import { STOCK_TRANSFER_STATUS_FIELDS } from '../../utils/stock-transfer-status-form';

interface StockTransferStatusFormProps {
  transfer: StockTransfer;
  title: string;
  submitButtonText: string;
  actions?: ReactNode;
  productNameById?: ReadonlyMap<string, string>;
  productConversionsById?: ReadonlyMap<string, { unitOfMeasure: number; factorToBase: string }[]>;
  locationNameById?: ReadonlyMap<string, string>;
}

const BACK = { to: STOCK_TRANSFERS_PATH, label: 'Back to transfer shipments' };

/** Dispatch / fulfil a transfer, built from the shared form builder. */
export function StockTransferStatusForm({
  transfer,
  title,
  submitButtonText,
  actions,
  productNameById,
  productConversionsById,
  locationNameById,
}: StockTransferStatusFormProps) {
  const dispatch = useStockTransferStatusForm(transfer.id, transfer.status);
  const isSubmitting = dispatch.form.formState.isSubmitting;
  const remainingQuantity = Math.max(
    0,
    Number(transfer.quantity ?? '0') - Number(transfer.fulfilledQuantity ?? '0'),
  );
  const conversions = (productConversionsById?.get(transfer.productId) ?? []).map((row) => ({
    unitOfMeasure: row.unitOfMeasure,
    factorToBase: Number.parseInt(row.factorToBase, 10),
  }));
  const quantity = (value: string | number | null | undefined) =>
    formatBaseQuantityWithBestUnits(String(value ?? '0'), conversions);

  return (
    <FormProvider {...dispatch.form}>
      <InventoryFormPage
        title={title}
        back={BACK}
        onSubmit={dispatch.onSubmit}
        submitLabel={submitButtonText}
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
        description="This step records what the source has dispatched. Receipt acknowledgement happens on the receiving screen."
        actions={actions}
      >
        <FormErrorBanner message={dispatch.serverError} onDismiss={dispatch.clearServerError} />
        <FormSection title="Transfer" columns={1}>
          <InventoryFieldList
            items={[
              {
                label: 'Product',
                value: productNameById?.get(transfer.productId) ?? transfer.productId,
              },
              {
                label: 'From',
                value: locationNameById?.get(transfer.fromLocationId) ?? transfer.fromLocationId,
              },
              {
                label: 'To',
                value: locationNameById?.get(transfer.toLocationId) ?? transfer.toLocationId,
              },
              { label: 'Quantity', value: quantity(transfer.quantity) },
              { label: 'Fulfilled', value: quantity(transfer.fulfilledQuantity) },
              { label: 'Remaining', value: quantity(remainingQuantity) },
              {
                label: 'Acknowledged Receipt',
                value: quantity(Number(transfer.acceptance?.totalAccepted ?? '0')),
              },
              {
                label: 'Pending Receipt Ack',
                value: quantity(Number(transfer.acceptance?.pendingToAcknowledge ?? '0')),
              },
            ]}
          />
        </FormSection>
        <FormSection title="Dispatch" columns={1}>
          <FormFields
            fields={STOCK_TRANSFER_STATUS_FIELDS}
            mode="edit"
            columns={1}
            disabled={isSubmitting}
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
