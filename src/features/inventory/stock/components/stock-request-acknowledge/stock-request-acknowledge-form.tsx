import type { ReactNode } from 'react';
import { FormProvider } from 'react-hook-form';
import { FormErrorBanner } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import { useStockRequestAcknowledgeForm } from '../../hooks/use-stock-request-acknowledge-form';
import { ReceiptAcknowledgementFields } from '../receipt-acknowledgement';
import { StockRequestAcknowledgeSummary } from './stock-request-acknowledge-summary';

interface StockRequestAcknowledgeFormProps {
  /** Read-only context shown above the form, e.g. the line quantities. */
  before?: ReactNode;
  requestId: string;
  lineId: string;
  pendingAckBase: number;
  conversionRows: { unitOfMeasure: number; factorToBase: number }[];
  baseUnitOfMeasure: number;
}

export function StockRequestAcknowledgeForm({
  before,
  requestId,
  lineId,
  pendingAckBase,
  conversionRows,
  baseUnitOfMeasure,
}: StockRequestAcknowledgeFormProps) {
  const receipt = useStockRequestAcknowledgeForm({
    requestId,
    lineId,
    conversionRows,
    baseUnitOfMeasure,
    pendingAckBase,
  });
  const isSubmitting = receipt.form.formState.isSubmitting;
  const { quantities } = receipt;

  return (
    <FormProvider {...receipt.form}>
      <InventoryFormPage
        title="Acknowledge request line receipt"
        back={{ to: `/inventory/stock-requests/receive/${requestId}`, label: 'Back to request' }}
        onSubmit={receipt.onSubmit}
        submitLabel="Acknowledge Receipt"
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
        width="form"
      >
        {before}
        <FormErrorBanner message={receipt.serverError} onDismiss={receipt.clearServerError} />
        <FormSection title="Receipt acknowledgement" columns={1}>
          <ReceiptAcknowledgementFields
            unitOptions={receipt.unitOptions}
            notesLabel="Notes"
            notesPlaceholder="Optional receiving remarks (include missing/damaged details)"
            disabled={isSubmitting}
            summary={
              <StockRequestAcknowledgeSummary
                receivedBase={quantities.receivedBase}
                damagedBase={quantities.damagedBase}
                missingBase={quantities.missingBase}
                acknowledgedBase={quantities.netBase}
                pendingAfterBase={quantities.remainingBase}
                conversionRows={conversionRows}
              />
            }
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
