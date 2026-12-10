import { useMemo } from 'react';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import type { StockRequestAllocationCandidate } from '@/features/inventory/stock/types/inventory-stock.types';

interface StockRequestAllocationCandidatesTableProps {
  candidates: StockRequestAllocationCandidate[];
  locationNameById: Map<string, string>;
}

const getRowId = (row: StockRequestAllocationCandidate) => row.locationId;

export function StockRequestAllocationCandidatesTable({
  candidates,
  locationNameById,
}: StockRequestAllocationCandidatesTableProps) {
  const columns = useMemo<VxColumnDef<StockRequestAllocationCandidate>[]>(
    () => [
      {
        id: 'location',
        header: 'Location',
        enableSorting: false,
        cell: ({ row }) => locationNameById.get(row.original.locationId) ?? row.original.locationId,
      },
      {
        id: 'available',
        accessorKey: 'availableQuantity',
        header: 'Available (base)',
        enableSorting: false,
      },
    ],
    [locationNameById],
  );
  if (!candidates.length) return null;

  return (
    <section aria-labelledby="stock-request-allocation-order" className="mb-4 space-y-2">
      <h2 id="stock-request-allocation-order" className="text-sm font-medium">
        Suggested source order (auto-allocation)
      </h2>
      <ClientDataTable
        label="Suggested source order"
        tableId="stock-request-allocation-candidates"
        columns={columns}
        getRowId={getRowId}
        rows={candidates}
        initialPageSize={10}
        emptyTitle="No source locations"
      />
    </section>
  );
}
