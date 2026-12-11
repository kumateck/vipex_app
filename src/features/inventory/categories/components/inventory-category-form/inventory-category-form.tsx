import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  INVENTORY_CATEGORIES_PATH,
  useInventoryCategoryForm,
} from '../../hooks/use-inventory-category-form';
import { INVENTORY_CATEGORY_FIELDS } from '../../utils/inventory-category-form';

const BACK = { to: INVENTORY_CATEGORIES_PATH, label: 'Back to categories' };

/** Create and edit product category page, built from the shared form builder. */
export function InventoryCategoryForm({ mode }: { mode: 'create' | 'edit' }) {
  const category = useInventoryCategoryForm(mode);
  const isSubmitting = category.form.formState.isSubmitting;
  return (
    <FormProvider {...category.form}>
      <InventoryFormPage
        title={category.isEdit ? 'Edit product category' : 'Create product category'}
        back={BACK}
        onSubmit={category.onSubmit}
        submitLabel={category.isEdit ? 'Save changes' : 'Create category'}
        submittingLabel={category.isEdit ? 'Saving...' : 'Creating...'}
        isSubmitting={isSubmitting}
        loading={category.loading}
        error={category.loadError}
        onRetry={category.retry}
      >
        <FormErrorBanner message={category.serverError} onDismiss={category.clearServerError} />
        <FormSection title="Category" columns={1}>
          <FormFields
            fields={INVENTORY_CATEGORY_FIELDS}
            mode={mode}
            columns={1}
            disabled={isSubmitting}
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
