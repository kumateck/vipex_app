import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InventoryLocationType } from '@/db/schemas/enums';
import { useListStockLotsQuery } from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  tableDate,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { STOCK_LOT_STATUS, statusOrUnknown } from '../../utils/inventory-status-labels';

type LotRow = NonNullable<ReturnType<typeof useListStockLotsQuery>['data']>['data'][number];
type LocationTab = 'all' | 'main' | 'branch' | 'consumption';

const LOCATION_TYPE: Record<LocationTab, number | null> = {
  all: null,
  main: InventoryLocationType.MAIN_STORE,
  branch: InventoryLocationType.BRANCH_STORE,
  consumption: InventoryLocationType.CONSUMPTION_LOCATION,
};
const getRowId = (row: LotRow) => row.id;
const viewUrl = (id: string) => `/inventory/stock-lots/view/${id}`;
const qty = (value: string) => <span className="tabular-nums">{value}</span>;

function useLotColumns(productName: Map<string, string>, locationName: Map<string, string>) {
  return useMemo<VxColumnDef<LotRow>[]>(
    () => [
      {
        id: 'batch',
        header: 'Batch',
        cell: ({ row }) => (
          <Link className="underline" to={viewUrl(row.original.id)}>
            {row.original.batchNumber}
          </Link>
        ),
      },
      {
        id: 'item',
        header: 'Item',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Product',
                value: productName.get(row.original.productId) ?? row.original.productId,
                strong: true,
              },
              {
                label: 'Location',
                value: locationName.get(row.original.locationId) ?? row.original.locationId,
              },
            ]}
          />
        ),
      },
      {
        id: 'quantity',
        header: 'Quantity',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'On hand', value: qty(row.original.quantityOnHand), strong: true },
              { label: 'Reserved', value: qty(row.original.reservedQuantity) },
            ]}
          />
        ),
      },
      {
        id: 'expiry',
        header: 'Expiry',
        cell: ({ row }) => (
          <span className="tabular-nums">{tableDate(row.original.expiryDate)}</span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = statusOrUnknown(STOCK_LOT_STATUS, row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <Button asChild size="sm" variant="outline">
            <Link to={`/inventory/stock-lots/traceability/${row.original.id}`}>Traceability</Link>
          </Button>
        ),
      },
    ],
    [productName, locationName],
  );
}

/** Stock lots (ERP list template). Location-type tabs filter on the server, as before. */
export function StockLotsListPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const branchId = useAuthStore((state) => state.user?.branch?.id ?? null);
  const navigate = useNavigate();
  const [tab, setTab] = useState<LocationTab>('all');
  const filters = useMemo(
    () => ({
      companyId: companyId ?? '',
      branchId: branchId ?? undefined,
      locationType: LOCATION_TYPE[tab],
    }),
    [branchId, companyId, tab],
  );
  const table = useServerTable({ filters });
  const result = useListStockLotsQuery(table.request, { skip: !companyId || !branchId });
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const productName = useMemo(
    () => new Map(products.map((p) => [p.id, p.name] as const)),
    [products],
  );
  const locationName = useMemo(
    () => new Map(locations.map((l) => [l.id, l.name] as const)),
    [locations],
  );
  const columns = useLotColumns(productName, locationName);

  return (
    <ListPage
      title="Stock lots"
      description="Batches of stock with their location, quantities and expiry."
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/inventory/stock-lots/analytics">Lot analytics</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/inventory/stock-lots/expiry-alerts">Expiry alerts</Link>
          </Button>
          <Button asChild>
            <Link to="/inventory/stock-lots/new">Create lot</Link>
          </Button>
        </>
      }
      aboveTable={
        <Tabs value={tab} onValueChange={(value) => setTab(value as LocationTab)}>
          <TabsList>
            <TabsTrigger value="all">All types</TabsTrigger>
            <TabsTrigger value="main">Main store</TabsTrigger>
            <TabsTrigger value="branch">Branch store</TabsTrigger>
            <TabsTrigger value="consumption">Consumption</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <ServerDataTable
        label="Stock lots"
        tableId="inventory-stock-lots"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        onRowOpen={(row) => navigate(viewUrl(row.id))}
        emptyTitle="No lots found"
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search batch, product or location',
            }}
            active={table.search.trim() !== ''}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Stock lots could not be loaded.')}
      />
    </ListPage>
  );
}
