import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import { Textarea } from '@/components/ui/textarea';
import { FormSection } from '@/shared/layout';
import type { useParcelFinancialRepair } from '../hooks/use-parcel-financial-repair';

type Preview = NonNullable<ReturnType<typeof useParcelFinancialRepair>['preview']>;

function money(amountPsw: number) {
  return `GHS ${(amountPsw / 100).toFixed(2)}`;
}

/** The reviewed parcel's amounts, and the reason box when a repair is needed. */
export function FinancialRepairPreview({
  preview,
  reason,
  onReasonChange,
}: {
  preview: Preview;
  reason: string;
  onReasonChange: (value: string) => void;
}) {
  return (
    <section aria-label="Repair preview">
      <FormSection
        title={preview.bookingCode}
        description={preview.trackingCode}
        actions={<ViewParcelDetailsButton parcelId={preview.id} label="Full Details" />}
      >
        <ParcelPickupOffice
          parcel={preview}
          className="text-muted-foreground text-sm md:col-span-2"
        />
        <dl className="grid gap-3 text-sm sm:grid-cols-2 md:col-span-2">
          <div>
            <dt className="text-muted-foreground">Parcel charge</dt>
            <dd>{money(preview.chargePsw)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Active principal paid</dt>
            <dd>{money(preview.activePrincipalPaidPsw)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Current To Be Paid</dt>
            <dd>{money(preview.currentToBePaidPsw)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Calculated To Be Paid</dt>
            <dd className="font-semibold">{money(preview.expectedToBePaidPsw)}</dd>
          </div>
        </dl>
        {preview.restriction ? (
          <div
            role="alert"
            className="border-status-warning/40 bg-status-warning-surface rounded-md border p-3 text-sm md:col-span-2"
          >
            <strong>Repair unavailable</strong>
            <p>{preview.restriction}</p>
          </div>
        ) : preview.needsRepair ? (
          <Textarea
            className="md:col-span-2"
            aria-label="Repair reason"
            placeholder="Reason for repair (at least 5 characters)"
            value={reason}
            maxLength={500}
            onChange={(event) => onReasonChange(event.target.value)}
          />
        ) : (
          <div role="status" className="rounded-md border p-3 text-sm md:col-span-2">
            <strong>No repair needed</strong>
            <p>The recorded amount matches active principal payments.</p>
          </div>
        )}
      </FormSection>
    </section>
  );
}
