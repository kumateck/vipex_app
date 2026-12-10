import type { ReactNode } from 'react';
import { FormProvider } from 'react-hook-form';
import { FormErrorBanner } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import { useStockTransferReceiveForm } from '../../hooks/use-stock-transfer-receive-form';
import type { StockTransfer } from '../../types/inventory-stock.types';
import { ReceiptAcknowledgementFields } from '../receipt-acknowledgement';
import { StockTransferReceiveSummary } from './stock-transfer-receive-summary';

interface StockTransferReceiveFormProps {
  /** Sections shown above the form (transfer facts, notices). */
  before?: ReactNode;
  transfer: StockTransfer;
  conversionRows: { unitOfMeasure: number; factorToBase: number }[];
  baseUnitOfMeasure: number;
  pendingAckBase: number;
}

export function StockTransferReceiveForm({
  transfer,
  conversionRows,
  baseUnitOfMeasure,
  pendingAckBase,
  before,
}: StockTransferReceiveFormProps) {
  const receipt = useStockTransferReceiveForm({
    transferId: transfer.id,
    conversionRows,
    baseUnitOfMeasure,
    pendingAckBase,
  });
  const isSubmitting = receipt.form.formState.isSubmitting;
  const { quantities } = receipt;

  return (
    <FormProvider {...receipt.form}>
      <InventoryFormPage
        title="Receive stock transfer"
        back={{ to: `/inventory/stock-transfers/edit/${transfer.id}`, label: 'Dispatch / fulfill' }}
        onSubmit={receipt.onSubmit}
        submitLabel="Acknowledge Receipt"
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
      >
        {before}
        <FormErrorBanner message={receipt.serverError} onDismiss={receipt.clearServerError} />
        <FormSection title="Receiving acknowledgement" columns={1}>
          <ReceiptAcknowledgementFields
            unitOptions={receipt.unitOptions}
            notesLabel="Receiving notes"
            notesPlaceholder="Optional receiving notes"
            disabled={isSubmitting}
            summary={
              <StockTransferReceiveSummary
                receivedBase={quantities.receivedBase}
                damagedBase={quantities.damagedBase}
                missingBase={quantities.missingBase}
                acceptedBase={quantities.netBase}
                remainingAfterAckBase={quantities.remainingBase}
                conversionRows={conversionRows}
              />
            }
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
