import { useMemo } from 'react';
import {
  useListInventoryLocationOptionsQuery,
  type InventoryLocationOption,
} from '@/features/inventory/locations/api/inventory-locations.api';
import {
  useListInventoryProductOptionsQuery,
  type InventoryProductOption,
} from '@/features/inventory/products/api/inventory-products.api';
import type { SelectOption } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';

const NO_PRODUCTS: InventoryProductOption[] = [];
const NO_LOCATIONS: InventoryLocationOption[] = [];

interface LookupOptions {
  /** Product label, e.g. with the SKU. Defaults to the name. */
  productLabel?: (product: { name: string; sku: string }) => string;
}

/** Product and location options for the stock forms (company scoped, same queries as before). */
export function useStockFormLookups({ productLabel }: LookupOptions = {}) {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const productsQuery = useListInventoryProductOptionsQuery({ companyId }, { skip: !companyId });
  const locationsQuery = useListInventoryLocationOptionsQuery({ companyId }, { skip: !companyId });
  const products = productsQuery.data;
  const locations = locationsQuery.data;

  const productOptions = useMemo<SelectOption[]>(
    () =>
      (products ?? []).map((product) => ({
        value: product.id,
        label: productLabel ? productLabel(product) : product.name,
      })),
    [productLabel, products],
  );
  const locationOptions = useMemo<SelectOption[]>(
    () => (locations ?? []).map((location) => ({ value: location.id, label: location.name })),
    [locations],
  );
  const productById = useMemo(
    () => new Map((products ?? []).map((product) => [product.id, product] as const)),
    [products],
  );

  const productsLoading = productsQuery.isLoading;
  const locationsLoading = locationsQuery.isLoading;
  /** Stable input for `stockItemFields`. */
  const itemFieldOptions = useMemo(
    () => ({ productOptions, productsLoading, locationOptions, locationsLoading }),
    [locationOptions, locationsLoading, productOptions, productsLoading],
  );

  return {
    companyId,
    itemFieldOptions,
    products: products ?? NO_PRODUCTS,
    locations: locations ?? NO_LOCATIONS,
    productById,
    productOptions,
    locationOptions,
    productsLoading,
    locationsLoading,
  };
}
