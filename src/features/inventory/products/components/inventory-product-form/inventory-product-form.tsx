import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  INVENTORY_PRODUCTS_PATH,
  useInventoryProductForm,
} from '../../hooks/use-inventory-product-form';
import { INVENTORY_PRODUCT_TRAILING_FIELDS } from '../../utils/inventory-product-form';
import { ProductUnitConversionsField } from './product-unit-conversions-field';

const BACK = { to: INVENTORY_PRODUCTS_PATH, label: 'Back to products' };

/** Create and edit inventory product page, built from the shared form builder. */
export function InventoryProductForm({ mode }: { mode: 'create' | 'edit' }) {
  const product = useInventoryProductForm(mode);
  const isSubmitting = product.form.formState.isSubmitting;
  return (
    <FormProvider {...product.form}>
      <InventoryFormPage
        title={product.isEdit ? 'Edit inventory product' : 'Create inventory product'}
        back={BACK}
        onSubmit={product.onSubmit}
        submitLabel={product.isEdit ? 'Save changes' : 'Create inventory product'}
        submittingLabel={product.isEdit ? 'Saving...' : 'Creating...'}
        isSubmitting={isSubmitting}
        loading={product.loading}
        error={product.loadError}
        onRetry={product.retry}
      >
        <FormErrorBanner message={product.serverError} onDismiss={product.clearServerError} />
        <FormSection title="Product" columns={1}>
          <FormFields fields={product.mainFields} mode={mode} columns={1} disabled={isSubmitting} />
          <ProductUnitConversionsField disabled={isSubmitting} />
          <FormFields
            fields={INVENTORY_PRODUCT_TRAILING_FIELDS}
            mode={mode}
            columns={1}
            disabled={isSubmitting}
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
