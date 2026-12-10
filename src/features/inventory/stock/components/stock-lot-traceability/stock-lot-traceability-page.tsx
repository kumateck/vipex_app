import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import { DetailPage } from '@/shared/layout';
import { useGetStockLotTraceabilityQuery } from '@/features/inventory/api';
import type { StockLotTraceability } from '@/features/inventory/stock/types/inventory-stock.types';
import { useInventoryNameLookups } from '../../hooks/use-inventory-name-lookups';

type ProcurementLink = StockLotTraceability['procurementLinks'][number];

const linkId = (row: ProcurementLink) => row.goodsReceiptItemId;

const LINK_COLUMNS: VxColumnDef<ProcurementLink>[] = [
  { id: 'receiptNo', accessorKey: 'receiptNo', header: 'GRN', enableHiding: false },
  {
    id: 'po',
    header: 'PO',
    cell: ({ row }) => row.original.poNo ?? row.original.purchaseOrderId ?? 'N/A',
  },
  {
    id: 'supplier',
    header: 'Supplier',
    cell: ({ row }) => row.original.supplierName ?? row.original.supplierId ?? 'N/A',
  },
  { id: 'receivedQuantity', accessorKey: 'receivedQuantity', header: 'Received Qty' },
  {
    id: 'receivedAt',
    accessorKey: 'receivedAt',
    header: 'Received At',
    cell: ({ row }) =>
      row.original.receivedAt ? formatDateTimeShared(row.original.receivedAt) : 'N/A',
  },
];

export function StockLotTraceabilityPage() {
  const { id = '' } = useParams();
  const { data, isLoading, error, refetch } = useGetStockLotTraceabilityQuery(id, { skip: !id });
  const names = useInventoryNameLookups();
  const lot = data?.lot;

  return (
    <DetailPage
      title={lot ? `Lot ${lot.batchNumber} traceability` : 'Lot Traceability'}
      description={
        lot
          ? `${names.productName(lot.productId)} at ${names.locationName(lot.locationId)}`
          : undefined
      }
      back={{ to: '/inventory/stock-lots', label: 'Back to lots' }}
      actions={
        <Button asChild variant="outline">
          <Link to={`/inventory/stock-lots/view/${id}`}>Lot detail</Link>
        </Button>
      }
      loading={isLoading}
      error={error}
      onRetry={() => void refetch()}
    >
      {!isLoading && !data && !error ? (
        <p className="text-muted-foreground text-sm">Traceability not found.</p>
      ) : null}
      {data ? (
        <ClientDataTable
          label="Procurement links"
          tableId="stock-lot-procurement-links"
          columns={LINK_COLUMNS}
          getRowId={linkId}
          rows={data.procurementLinks}
          emptyTitle="No procurement links found."
        />
      ) : null}
    </DetailPage>
  );
}
