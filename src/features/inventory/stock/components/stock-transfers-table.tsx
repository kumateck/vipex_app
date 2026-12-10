import { useMemo } from 'react';
import { useListStockTransfersQuery } from '@/features/inventory/api';
import { useStockListTable } from '../hooks/use-stock-list-table';
import { createStockTransferColumns } from './stock-transfer-columns';
import { StockListTable } from './stock-list-table';

/** Stock transfers: location-type tabs, server search, paging and sorting as before. */
export function StockTransfersTable() {
  const list = useStockListTable();
  const result = useListStockTransfersQuery(list.table.request, { skip: list.skip });
  const columns = useMemo(
    () =>
      createStockTransferColumns(
        list.productNameById,
        list.locationNameById,
        list.productConversionsById,
      ),
    [list.productNameById, list.locationNameById, list.productConversionsById],
  );
  return (
    <StockListTable
      noun="stock transfers"
      tableId="inventory-stock-transfers"
      list={list}
      result={result}
      columns={columns}
    />
  );
}
