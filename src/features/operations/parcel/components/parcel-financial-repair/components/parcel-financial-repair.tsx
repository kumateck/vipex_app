import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormPage, FormSection } from '@/shared/layout';
import { useParcelFinancialRepair } from '../hooks/use-parcel-financial-repair';
import { FinancialRepairPreview } from './financial-repair-preview';

/** Review a parcel's To Be Paid amount and apply an audited repair (form page template). */
export function ParcelFinancialRepair() {
  const state = useParcelFinancialRepair();
  const { preview } = state;
  const canRepair = Boolean(preview && !preview.restriction && preview.needsRepair);
  return (
    <FormPage
      title="Parcel Financial Repair"
      description="Review and repair a parcel’s To Be Paid amount using its charge and active principal payments. Each repair is recorded in the audit log."
      footerNote={preview ? null : 'Review a parcel to see whether it needs a repair.'}
      footerActions={
        canRepair ? (
          <Button
            onClick={state.applyRepair}
            disabled={state.isSaving || state.reason.trim().length < 5}
          >
            {state.isSaving ? 'Repairing…' : 'Apply repair'}
          </Button>
        ) : null
      }
    >
      <FormSection title="Find parcel" columns={1}>
        <form className="flex gap-2" onSubmit={state.findParcel}>
          <Input
            aria-label="Booking or tracking code"
            placeholder="Booking code or tracking code"
            value={state.searchInput}
            onChange={(event) => state.setSearchInput(event.target.value)}
            minLength={3}
            required
          />
          <Button type="submit" disabled={state.isLoading}>
            {state.isLoading ? 'Searching…' : 'Review'}
          </Button>
        </form>
      </FormSection>
      {preview ? (
        <FinancialRepairPreview
          preview={preview}
          reason={state.reason}
          onReasonChange={state.setReason}
        />
      ) : null}
    </FormPage>
  );
}
