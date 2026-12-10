import { useCallback, useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  useListProcurementSupplierOptionsQuery,
  useListPurchaseRequestsQuery,
} from '../api/procurement.api';

/** Purchase requests with server search, status and supplier filters (same parameters as before). */
export function usePurchaseRequestsList() {
  const [status, setStatus] = useState(ALL);
  const [supplierId, setSupplierId] = useState(ALL);
  const filters = useMemo(
    () => ({
      status: status === ALL ? undefined : Number(status),
      supplierId: supplierId === ALL ? undefined : supplierId,
    }),
    [status, supplierId],
  );
  const table = useServerTable({ filters });
  const result = useListPurchaseRequestsQuery(table.request);
  const { data: suppliers = [] } = useListProcurementSupplierOptionsQuery();

  const filtered = table.search.trim() !== '' || status !== ALL || supplierId !== ALL;
  const resetFilters = useCallback(() => {
    table.setSearch('');
    setStatus(ALL);
    setSupplierId(ALL);
  }, [table]);

  return {
    table,
    result,
    suppliers,
    status,
    setStatus,
    supplierId,
    setSupplierId,
    filtered,
    resetFilters,
  };
}
