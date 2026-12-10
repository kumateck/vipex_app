import { useMemo } from 'react';
import { ServerDataTable, serverListProps, useServerTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { useListInventoryCategoriesQuery } from '../api/inventory-categories.api';
import type { InventoryCategory } from '../types/inventory-category.types';
import { createInventoryCategoryColumns } from './inventory-category-columns';

const getRowId = (row: InventoryCategory) => row.id;

/** Inventory categories: server search, paging and sorting with the company filter, as before. */
export function InventoryCategoriesTable() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const filters = useMemo(() => ({ companyId }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListInventoryCategoriesQuery(table.request, { skip: !companyId });
  const columns = useMemo(() => createInventoryCategoryColumns(), []);
  const searching = table.search.trim() !== '';

  return (
    <ServerDataTable
      label="Inventory categories"
      tableId="inventory-categories"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      columnToggle
      emptyTitle={searching ? 'No categories match this search' : 'No categories yet'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search categories',
          }}
          active={searching}
          onReset={() => table.setSearch('')}
        />
      }
      {...serverListProps(table, result, 'Inventory categories could not be loaded.')}
    />
  );
}
