import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormActions } from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import { useCreateProcurementDemandsFromFleetLowStockMutation } from '../../api/procurement.api';

export function ProcurementDemandsFleetLowStockPage() {
  const navigate = useNavigate();
  const [limit, setLimit] = useState('100');
  const [replenishMultiplier, setReplenishMultiplier] = useState('1');
  const [usePolicyRules, setUsePolicyRules] = useState(true);
  const [createFromFleetLowStock, { isLoading }] =
    useCreateProcurementDemandsFromFleetLowStockMutation();

  const onCreateDemands = async () => {
    try {
      const result = await createFromFleetLowStock({
        limit: limit.trim() ? Number(limit) : 100,
        replenishMultiplier: replenishMultiplier.trim() ? Number(replenishMultiplier) : 1,
        usePolicyRules,
      }).unwrap();
      toast.success(
        `Fleet low-stock intake done. Candidates ${result.candidates}, created ${result.created}, deduped ${result.deduped}.`,
      );
      navigate('/procurement/demands');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create demands');
    }
  };

  return (
    <FormPage
      title="Fleet Low-Stock Intake"
      description="This creates procurement demands from fleet maintenance low-stock candidates."
      back={{ to: '/procurement/demands', label: 'Back to demands' }}
      onSubmit={(event) => {
        event.preventDefault();
        void onCreateDemands();
      }}
      width="form"
      footerActions={
        <FormActions
          mode="create"
          isSubmitting={isLoading}
          onCancel={() => navigate('/procurement/demands')}
          submitLabel="Create demands"
        />
      }
    >
      <FormSection
        title="Intake rules"
        columns={1}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/procurement/fleet-policies">Manage policy rules</Link>
          </Button>
        }
      >
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={usePolicyRules}
            onChange={(event) => setUsePolicyRules(event.target.checked)}
          />
          Apply branch/global fleet procurement policy rules
        </label>
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            type="number"
            min={1}
            max={500}
            value={limit}
            onChange={(event) => setLimit(event.target.value)}
            placeholder="Candidate limit"
          />
          <Input
            type="number"
            min={1}
            max={5}
            value={replenishMultiplier}
            onChange={(event) => setReplenishMultiplier(event.target.value)}
            placeholder="Replenish multiplier"
          />
        </div>
      </FormSection>
    </FormPage>
  );
}
