import { useMemo } from 'react';
import { useListStockLevelsQuery } from '@/features/inventory/api';
import { useStockListTable } from '../hooks/use-stock-list-table';
import { createStockLevelColumns } from './stock-level-columns';
import { StockListTable } from './stock-list-table';

/** Stock levels: location-type tabs, server search, paging and sorting as before. */
export function StockLevelsTable() {
  const list = useStockListTable({ productsNeedBranch: true });
  const result = useListStockLevelsQuery(list.table.request, { skip: list.skip });
  const columns = useMemo(
    () =>
      createStockLevelColumns(
        list.productNameById,
        list.locationNameById,
        list.productConversionsById,
      ),
    [list.productNameById, list.locationNameById, list.productConversionsById],
  );
  return (
    <StockListTable
      noun="stock levels"
      tableId="inventory-stock-levels"
      list={list}
      result={result}
      columns={columns}
    />
  );
}
