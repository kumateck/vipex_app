import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import {
  useConvertProcurementDemandsToPurchaseRequestsMutation,
  useListProcurementDemandsQuery,
  useListProcurementSupplierOptionsQuery,
} from '../api/procurement.api';

export const NO_SUPPLIER = '__none__';

/**
 * Demands list: server search and filters, selection of open demands across pages, and conversion
 * of the selection to purchase requests (same call and messages as before).
 */
export function useProcurementDemandsList() {
  const [status, setStatus] = useState(ALL);
  const [sourceModule, setSourceModule] = useState(ALL);
  const [supplierId, setSupplierId] = useState(NO_SUPPLIER);
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());

  const filters = useMemo(
    () => ({
      status: status === ALL ? undefined : Number(status),
      sourceModule: sourceModule === ALL ? undefined : sourceModule,
    }),
    [status, sourceModule],
  );
  const table = useServerTable({ filters });
  const result = useListProcurementDemandsQuery(table.request);
  const { data: suppliers = [] } = useListProcurementSupplierOptionsQuery();
  const [convertDemands, { isLoading: converting }] =
    useConvertProcurementDemandsToPurchaseRequestsMutation();

  const convertSelected = useCallback(async () => {
    if (!selected.size) {
      toast.error('Select at least one open demand');
      return;
    }
    try {
      const response = await convertDemands({
        demandIds: [...selected],
        supplierId: supplierId === NO_SUPPLIER ? null : supplierId,
      }).unwrap();
      toast.success(`Converted ${response.converted} demand(s) to purchase request(s).`);
      setSelected(new Set());
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to convert demands');
    }
  }, [convertDemands, selected, supplierId]);

  const filtered = table.search.trim() !== '' || status !== ALL || sourceModule !== ALL;
  const resetFilters = useCallback(() => {
    table.setSearch('');
    setStatus(ALL);
    setSourceModule(ALL);
  }, [table]);

  return {
    table,
    result,
    suppliers,
    status,
    setStatus,
    sourceModule,
    setSourceModule,
    supplierId,
    setSupplierId,
    selected,
    setSelected,
    convertSelected,
    converting,
    filtered,
    resetFilters,
  };
}
