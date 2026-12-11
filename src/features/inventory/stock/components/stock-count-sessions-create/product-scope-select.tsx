import { memo } from 'react';
import { MultiSelect } from '@/components/ui/multi-select';
import type { CustomFieldRenderProps } from '@/shared/forms';

interface ProductScopeSelectProps extends Pick<CustomFieldRenderProps, 'value' | 'onChange'> {
  products: { id: string; name: string; sku: string }[];
  loading: boolean;
  disabled: boolean;
}

/** Optional product scope for a count session (multi-select; the builder has none). */
export const ProductScopeSelect = memo(function ProductScopeSelect({
  products,
  loading,
  disabled,
  value,
  onChange,
}: ProductScopeSelectProps) {
  return (
    <MultiSelect
      options={products}
      value={(value as string[] | undefined) ?? []}
      onValueChange={onChange}
      getLabel={(option) => `${option.name} (${option.sku})`}
      getValue={(option) => option.id}
      placeholder={loading ? 'Loading products...' : 'Select specific products'}
      searchPlaceholder="Search product"
      emptyMessage="No products found."
      disabled={disabled || loading}
    />
  );
});
