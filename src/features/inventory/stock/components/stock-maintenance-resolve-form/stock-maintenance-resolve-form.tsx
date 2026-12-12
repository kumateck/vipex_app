import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { useStockMaintenanceResolveForm } from '../../hooks/use-stock-maintenance-form';
import { MAINTENANCE_RESOLUTION_FIELDS } from '../../utils/stock-maintenance-form';

/** Resolve form on the maintenance detail page, built from the shared form builder. */
export function StockMaintenanceResolveForm({ recordId }: { recordId: string }) {
  const resolve = useStockMaintenanceResolveForm(recordId);
  const isSubmitting = resolve.form.formState.isSubmitting;
  return (
    <FormProvider {...resolve.form}>
      <FormSection title="Resolve record" columns={1}>
        <form noValidate onSubmit={resolve.onSubmit} className="space-y-4">
          <FormErrorBanner message={resolve.serverError} onDismiss={resolve.clearServerError} />
          <FormFields
            fields={MAINTENANCE_RESOLUTION_FIELDS}
            mode="create"
            columns={1}
            disabled={isSubmitting}
          />
          <Button type="submit" className="w-fit" disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            {isSubmitting ? 'Saving...' : 'Resolve'}
          </Button>
        </form>
      </FormSection>
    </FormProvider>
  );
}
