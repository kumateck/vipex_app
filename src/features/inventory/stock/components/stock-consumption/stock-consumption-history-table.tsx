import { useMemo } from 'react';
import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import type { UnitConversion } from '@/shared/inventory/unit-conversion';

interface StockConsumptionHistoryRow {
  id: string;
  productId: string;
  productName?: string | null;
  locationId: string;
  locationName?: string | null;
  quantity: string;
  createdAt?: string | null;
  notes?: string | null;
}

interface StockConsumptionHistoryTableProps {
  rows: StockConsumptionHistoryRow[];
  productConversionsById?: Map<string, UnitConversion[]>;
}

const getRowId = (row: StockConsumptionHistoryRow) => row.id;

function consumptionColumns(
  conversions?: Map<string, UnitConversion[]>,
): VxColumnDef<StockConsumptionHistoryRow>[] {
  return [
    {
      // Item group: product and location.
      id: 'item',
      accessorFn: (row) => row.productName || row.productId,
      header: 'Item',
      enableHiding: false,
      cell: ({ row }) => (
        <StackedCell
          className="min-w-44"
          lines={[
            {
              label: 'Product',
              value: row.original.productName || row.original.productId,
              strong: true,
            },
            { label: 'Location', value: row.original.locationName || row.original.locationId },
          ]}
        />
      ),
    },
    {
      id: 'quantity',
      header: 'Quantity',
      cell: ({ row }) =>
        formatBaseQuantityWithBestUnits(
          row.original.quantity,
          conversions?.get(row.original.productId),
        ),
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ row }) =>
        row.original.createdAt ? formatDateTimeShared(row.original.createdAt) : '-',
    },
    { id: 'notes', header: 'Notes', cell: ({ row }) => row.original.notes || '-' },
  ];
}

export function StockConsumptionHistoryTable({
  rows,
  productConversionsById,
}: StockConsumptionHistoryTableProps) {
  const columns = useMemo(
    () => consumptionColumns(productConversionsById),
    [productConversionsById],
  );
  return (
    <section aria-labelledby="stock-consumption-history" className="space-y-2">
      <h2 id="stock-consumption-history" className="text-sm font-semibold">
        Consumption history
      </h2>
      <ClientDataTable
        label="Consumption history"
        tableId="stock-consumption-history"
        columns={columns}
        getRowId={getRowId}
        rows={rows}
        initialSorting={[{ id: 'createdAt', desc: true }]}
        emptyTitle="No consumption records yet."
      />
    </section>
  );
}
