import { useMemo } from 'react';
import { useListStockMovementsQuery } from '@/features/inventory/api';
import { useStockListTable } from '../hooks/use-stock-list-table';
import { createStockMovementColumns } from './stock-movement-columns';
import { StockListTable } from './stock-list-table';

/** Stock movements: location-type tabs, server search, paging and sorting as before. */
export function StockMovementsTable() {
  const list = useStockListTable();
  const result = useListStockMovementsQuery(list.table.request, { skip: list.skip });
  const columns = useMemo(
    () =>
      createStockMovementColumns(
        list.productNameById,
        list.locationNameById,
        list.productConversionsById,
      ),
    [list.productNameById, list.locationNameById, list.productConversionsById],
  );
  return (
    <StockListTable
      noun="stock movements"
      tableId="inventory-stock-movements"
      list={list}
      result={result}
      columns={columns}
    />
  );
}
