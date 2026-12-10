import { useMemo } from 'react';
import { ServerDataTable, serverListProps, useServerTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import {
  useListInventoryProductCategoryOptionsQuery,
  useListInventoryProductsQuery,
} from '../api/inventory-products.api';
import type { InventoryProduct } from '../types/inventory-product.types';
import { createInventoryProductColumns } from './inventory-product-columns';

const getRowId = (row: InventoryProduct) => row.id;

/** Inventory products: server search, paging and sorting with the company filter, as before. */
export function InventoryProductsTable() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const filters = useMemo(() => ({ companyId }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListInventoryProductsQuery(table.request, { skip: !companyId });
  const { data: categoryOptions } = useListInventoryProductCategoryOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const categoryNameById = useMemo(
    () => new Map((categoryOptions ?? []).map((item) => [item.id, item.name] as const)),
    [categoryOptions],
  );
  const columns = useMemo(
    () => createInventoryProductColumns(categoryNameById),
    [categoryNameById],
  );
  const searching = table.search.trim() !== '';

  return (
    <ServerDataTable
      label="Inventory products"
      tableId="inventory-products"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      columnToggle
      emptyTitle={searching ? 'No products match this search' : 'No products yet'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search products',
          }}
          active={searching}
          onReset={() => table.setSearch('')}
        />
      }
      {...serverListProps(table, result, 'Inventory products could not be loaded.')}
    />
  );
}
