import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { FormPage, FormSection, SummaryStrip } from '@/shared/layout';
import { useRunFleetMaintenanceReorderDemandJobMutation } from '../../api/fleet-transport.api';

interface LastRun {
  lowStockCandidates: number;
  procurementDemandsCreated: number;
  procurementDemandIds: string[];
}

const FIELDS = [
  { key: 'dueWithinDays', label: 'Due within days', min: 0, max: 60 },
  { key: 'lowStockLimit', label: 'Low stock scan limit', min: 1, max: 1000 },
  { key: 'replenishMultiplier', label: 'Replenish multiplier', min: 1, max: 5 },
] as const;

/** Run the maintenance reorder job that turns low-stock parts into procurement demands. */
export function FleetMaintenanceProcurementReorderRunPage() {
  const [values, setValues] = useState({
    dueWithinDays: '0',
    lowStockLimit: '200',
    replenishMultiplier: '1',
  });
  const [lastRun, setLastRun] = useState<LastRun | null>(null);
  const [runReorder, { isLoading }] = useRunFleetMaintenanceReorderDemandJobMutation();

  const onRun = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await runReorder({
        dueWithinDays: values.dueWithinDays.trim() ? Number(values.dueWithinDays) : 0,
        lowStockLimit: values.lowStockLimit.trim() ? Number(values.lowStockLimit) : 200,
        replenishMultiplier: values.replenishMultiplier.trim()
          ? Number(values.replenishMultiplier)
          : 1,
      }).unwrap();
      setLastRun(result);
      toast.success(
        `Reorder run completed. Candidates ${result.lowStockCandidates}, demands created ${result.procurementDemandsCreated}.`,
      );
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to run reorder demand job');
    }
  };

  return (
    <FormPage
      title="Run maintenance reorder"
      description="Creates procurement demands for fleet parts below their reorder level."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance' }}
      actions={
        <Button asChild variant="outline">
          <Link to="/fleet-transport/maintenance/procurement/traceability">Traceability</Link>
        </Button>
      }
      onSubmit={onRun}
      footerActions={
        <Button type="submit" disabled={isLoading}>
          Run reorder job
        </Button>
      }
    >
      <FormSection title="Job settings" columns={3}>
        {FIELDS.map((field) => (
          <Field key={field.key}>
            <FieldLabel htmlFor={`reorder-${field.key}`}>{field.label}</FieldLabel>
            <Input
              id={`reorder-${field.key}`}
              type="number"
              min={field.min}
              max={field.max}
              value={values[field.key]}
              onChange={(e) =>
                setValues((current) => ({ ...current, [field.key]: e.target.value }))
              }
            />
          </Field>
        ))}
      </FormSection>
      <FormSection title="Last run" columns={1}>
        {lastRun ? (
          <SummaryStrip
            items={[
              { label: 'Low-stock candidates', value: lastRun.lowStockCandidates },
              { label: 'Procurement demands created', value: lastRun.procurementDemandsCreated },
              { label: 'Demand ids', value: lastRun.procurementDemandIds.join(', ') || '-' },
            ]}
          />
        ) : (
          <p className="text-muted-foreground text-sm">No run yet.</p>
        )}
      </FormSection>
    </FormPage>
  );
}
