import { useMemo } from 'react';
import { useListStockRequestsQuery } from '@/features/inventory/api';
import { useStockListTable } from '../hooks/use-stock-list-table';
import { createStockRequestColumns } from './stock-request-columns';
import { StockListTable } from './stock-list-table';

/** Stock requests: location-type tabs, server search, paging and sorting as before. */
export function StockRequestsTable() {
  const list = useStockListTable({ products: false });
  const result = useListStockRequestsQuery(list.table.request, { skip: list.skip });
  const columns = useMemo(
    () => createStockRequestColumns(list.locationNameById),
    [list.locationNameById],
  );
  return (
    <StockListTable
      noun="stock requests"
      tableId="inventory-stock-requests"
      list={list}
      result={result}
      columns={columns}
    />
  );
}
