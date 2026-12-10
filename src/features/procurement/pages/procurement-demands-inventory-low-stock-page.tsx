import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormActions } from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import { Input } from '@/components/ui/input';
import { useCreateProcurementDemandsFromInventoryLowStockMutation } from '../api/procurement.api';

export function ProcurementDemandsInventoryLowStockPage() {
  const navigate = useNavigate();
  const [rootLocationId, setRootLocationId] = useState('');
  const [targetMainStoreLocationId, setTargetMainStoreLocationId] = useState('');
  const [lowStockLimit, setLowStockLimit] = useState('200');
  const [runIntake, { isLoading }] = useCreateProcurementDemandsFromInventoryLowStockMutation();

  const onSubmit = async () => {
    try {
      const result = await runIntake({
        rootLocationId: rootLocationId.trim() || null,
        targetMainStoreLocationId: targetMainStoreLocationId.trim() || null,
        lowStockLimit: Number(lowStockLimit) || 200,
      }).unwrap();
      toast.success(
        `Scanned ${result.scanned}, created ${result.created}, deduped ${result.deduped}.`,
      );
    } catch (error) {
      toast.error(
        getApplicationErrorMessage(error, '') || 'Failed to create demands from inventory',
      );
    }
  };

  return (
    <FormPage
      title="Inventory Low-Stock Intake"
      back={{ to: '/procurement/demands', label: 'Back to demands' }}
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
      width="form"
      footerActions={
        <FormActions
          mode="create"
          isSubmitting={isLoading}
          onCancel={() => navigate('/procurement/demands')}
          submitLabel="Run intake"
        />
      }
    >
      <FormSection title="Intake scope" columns={1}>
        <Input
          placeholder="Root location id (optional)"
          value={rootLocationId}
          onChange={(event) => setRootLocationId(event.target.value)}
        />
        <Input
          placeholder="Target main store location id (optional)"
          value={targetMainStoreLocationId}
          onChange={(event) => setTargetMainStoreLocationId(event.target.value)}
        />
        <Input
          type="number"
          min={1}
          max={500}
          placeholder="Low stock scan limit"
          value={lowStockLimit}
          onChange={(event) => setLowStockLimit(event.target.value)}
        />
      </FormSection>
    </FormPage>
  );
}
