import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormActions } from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import { Textarea } from '@/components/ui/textarea';
import { useCreateProcurementPurchaseOrderFromAcceptedQuotesMutation } from '../api/procurement.api';

function parseIds(value: string): string[] {
  return value
    .split(/[,\n]/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ProcurementPurchaseOrdersCreatePage() {
  const navigate = useNavigate();
  const [quoteIdsInput, setQuoteIdsInput] = useState('');
  const [note, setNote] = useState('');
  const [createPurchaseOrder, { isLoading }] =
    useCreateProcurementPurchaseOrderFromAcceptedQuotesMutation();

  const onSubmit = async () => {
    const quoteIds = parseIds(quoteIdsInput);
    if (!quoteIds.length) {
      toast.error('Provide at least one accepted quote id');
      return;
    }

    try {
      const result = await createPurchaseOrder({
        quoteIds,
        note: note.trim() || null,
      }).unwrap();
      toast.success(`Purchase order ${result.poNo} created`);
      navigate('/procurement/purchase-orders');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create purchase order');
    }
  };

  return (
    <FormPage
      title="Create Purchase Order From Accepted Quotes"
      back={{ to: '/procurement/purchase-orders', label: 'Purchase orders' }}
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
      width="form"
      footerActions={
        <FormActions
          mode="create"
          isSubmitting={isLoading}
          onCancel={() => navigate('/procurement/purchase-orders')}
          submitLabel="Create purchase order"
        />
      }
    >
      <FormSection title="Accepted quotes" columns={1}>
        <Textarea
          placeholder="Accepted quote IDs (comma or newline separated)"
          value={quoteIdsInput}
          onChange={(event) => setQuoteIdsInput(event.target.value)}
        />
        <Textarea
          placeholder="Note (optional)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </FormSection>
    </FormPage>
  );
}
