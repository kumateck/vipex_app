import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { StockLotAnalytics } from '@/features/inventory/stock/types/inventory-stock.types';

export type AgingBucket = StockLotAnalytics['agingBuckets'][number];
export type FefoItem = StockLotAnalytics['fefoCompliance']['items'][number];

const day = (value?: string | null) => (value ? new Date(value).toLocaleDateString() : 'N/A');

export const AGING_COLUMNS: VxColumnDef<AgingBucket>[] = [
  { id: 'bucket', accessorKey: 'bucket', header: 'Bucket', enableHiding: false },
  { id: 'lotCount', accessorKey: 'lotCount', header: 'Lots' },
  { id: 'quantity', accessorKey: 'quantity', header: 'Quantity' },
];

export function fefoColumns(
  productName: (id: string) => string,
  locationName: (id: string) => string,
): VxColumnDef<FefoItem>[] {
  return [
    {
      id: 'issuedAt',
      accessorKey: 'issuedAt',
      header: 'Issued At',
      enableHiding: false,
      cell: ({ row }) =>
        row.original.issuedAt ? formatDateTimeShared(row.original.issuedAt) : 'N/A',
    },
    {
      // Item group: product and location.
      id: 'item',
      header: 'Item',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-44"
          lines={[
            { label: 'Product', value: productName(row.original.productId), strong: true },
            { label: 'Location', value: locationName(row.original.locationId) },
          ]}
        />
      ),
    },
    {
      // Lot group: issued batch and expiry against the earliest expiry FEFO expected.
      id: 'lot',
      header: 'Lot',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-44"
          lines={[
            { label: 'Issued batch', value: row.original.issuedLotBatchNumber, strong: true },
            { label: 'Issued expiry', value: day(row.original.issuedLotExpiryDate) },
            { label: 'Expected earliest', value: day(row.original.expectedEarliestExpiryDate) },
          ]}
        />
      ),
    },
  ];
}
