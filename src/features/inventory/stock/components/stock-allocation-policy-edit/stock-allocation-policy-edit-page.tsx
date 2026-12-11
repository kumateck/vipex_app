import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  STOCK_ALLOCATION_POLICY_PATH,
  useStockAllocationPolicyForm,
} from '../../hooks/use-stock-allocation-policy-form';
import { STOCK_ALLOCATION_POLICY_FIELDS } from '../../utils/stock-allocation-policy-form';

const BACK = { to: STOCK_ALLOCATION_POLICY_PATH, label: 'Back to allocation policy' };

/** Edit stock allocation policy page, built from the shared form builder. */
export function StockAllocationPolicyEditPage() {
  const policy = useStockAllocationPolicyForm();
  const isSubmitting = policy.form.formState.isSubmitting;
  return (
    <FormProvider {...policy.form}>
      <InventoryFormPage
        title="Edit Stock Allocation Policy"
        back={BACK}
        onSubmit={policy.onSubmit}
        submitLabel="Save policy"
        isSubmitting={isSubmitting}
      >
        <FormErrorBanner message={policy.serverError} onDismiss={policy.clearServerError} />
        <FormSection title="Policy" columns={1}>
          <FormFields
            fields={STOCK_ALLOCATION_POLICY_FIELDS}
            mode="edit"
            columns={2}
            disabled={isSubmitting}
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
