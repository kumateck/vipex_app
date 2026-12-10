import { useMemo } from 'react';
import { useListStockMaintenanceRecordsQuery } from '@/features/inventory/api';
import { useStockListTable } from '../hooks/use-stock-list-table';
import { createStockMaintenanceColumns } from './stock-maintenance-columns';
import { StockListTable } from './stock-list-table';

/** Stock maintenance records: location-type tabs, server search, paging and sorting as before. */
export function StockMaintenanceTable() {
  const list = useStockListTable();
  const result = useListStockMaintenanceRecordsQuery(list.table.request, { skip: list.skip });
  const columns = useMemo(
    () => createStockMaintenanceColumns(list.productNameById, list.locationNameById),
    [list.productNameById, list.locationNameById],
  );
  return (
    <StockListTable
      noun="stock maintenance records"
      tableId="inventory-stock-maintenance"
      list={list}
      result={result}
      columns={columns}
    />
  );
}
