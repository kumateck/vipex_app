import { useMemo } from 'react';
import { useListStockAdjustmentsQuery } from '@/features/inventory/api';
import { useStockListTable } from '../hooks/use-stock-list-table';
import { createStockAdjustmentColumns } from './stock-adjustment-columns';
import { StockListTable } from './stock-list-table';

/** Stock adjustments: location-type tabs, server search, paging and sorting as before. */
export function StockAdjustmentsTable() {
  const list = useStockListTable();
  const result = useListStockAdjustmentsQuery(list.table.request, { skip: list.skip });
  const columns = useMemo(
    () => createStockAdjustmentColumns(list.productNameById, list.locationNameById),
    [list.productNameById, list.locationNameById],
  );
  return (
    <StockListTable
      noun="stock adjustments"
      tableId="inventory-stock-adjustments"
      list={list}
      result={result}
      columns={columns}
    />
  );
}
