import { useMemo } from 'react';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { useAuthStore } from '@/stores/auth-store';

/** Product and location names by id for the signed-in company; falls back to the id. */
export function useInventoryNameLookups() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  return useMemo(() => {
    const locationNames = new Map(locations.map((row) => [row.id, row.name] as const));
    const productNames = new Map(products.map((row) => [row.id, row.name] as const));
    return {
      locationName: (id: string) => locationNames.get(id) ?? id,
      productName: (id: string) => productNames.get(id) ?? id,
    };
  }, [locations, products]);
}
