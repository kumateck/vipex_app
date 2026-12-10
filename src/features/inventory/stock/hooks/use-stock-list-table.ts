import { useMemo, useState } from 'react';
import { InventoryLocationType } from '@/db/schemas/enums';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import type { ProductConversionsById } from '../utils/stock-quantity';

export type StockLocationTab = 'all' | 'main' | 'branch' | 'consumption';

const LOCATION_TYPE_BY_TAB: Record<StockLocationTab, number | null> = {
  all: null,
  main: InventoryLocationType.MAIN_STORE,
  branch: InventoryLocationType.BRANCH_STORE,
  consumption: InventoryLocationType.CONSUMPTION_LOCATION,
};

interface Options {
  /** Load product names and unit conversions (not needed by stock requests). */
  products?: boolean;
  /** Stock levels also waited for the branch before loading product options. */
  productsNeedBranch?: boolean;
}

/**
 * State shared by the stock list tables: the location-type tab, the company/branch/location-type
 * filters, server paging/search/sort, and product and location name lookups. Same requests as the
 * old tables: the list is skipped until company and branch are known, and a tab change returns to page 1.
 */
export function useStockListTable({ products = true, productsNeedBranch = false }: Options = {}) {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const branchId = useAuthStore((state) => state.user?.branch?.id ?? null);
  const [locationTab, setLocationTab] = useState<StockLocationTab>('all');
  const filters = useMemo(
    () => ({ companyId, branchId, locationType: LOCATION_TYPE_BY_TAB[locationTab] }),
    [companyId, branchId, locationTab],
  );
  const table = useServerTable({ filters });

  const { data: productOptions = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !products || !companyId || (productsNeedBranch && !branchId) },
  );
  const { data: locationOptions = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );

  const productNameById = useMemo(
    () => new Map(productOptions.map((product) => [product.id, product.name] as const)),
    [productOptions],
  );
  const productConversionsById: ProductConversionsById = useMemo(
    () =>
      new Map(
        productOptions.map((product) => [product.id, product.unitConversions ?? []] as const),
      ),
    [productOptions],
  );
  const locationNameById = useMemo(
    () => new Map(locationOptions.map((location) => [location.id, location.name] as const)),
    [locationOptions],
  );

  return {
    table,
    skip: !companyId || !branchId,
    locationTab,
    setLocationTab,
    productNameById,
    productConversionsById,
    locationNameById,
  };
}
