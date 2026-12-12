import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ClientDataTable,
  StackedCell,
  tableDate,
  useClientSearch,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge, SummaryStrip } from '@/shared/layout';
import { DAYS_AHEAD, useStockLotExpiryAlerts } from '../../hooks/use-stock-lot-expiry-alerts';
import type { StockLotExpiryAlertRow } from '../../types/inventory-stock.types';
import { STOCK_LOT_STATUS, statusOf } from '../../utils/inventory-status-labels';

const getRowId = (row: StockLotExpiryAlertRow) => row.id;
const NONE: StockLotExpiryAlertRow[] = [];
const qty = (value: string) => <span className="tabular-nums">{value}</span>;

const COLUMNS: VxColumnDef<StockLotExpiryAlertRow>[] = [
  { accessorKey: 'batchNumber', header: 'Batch' },
  {
    // Item group: sorts by product, as the old Product column did.
    id: 'item',
    accessorFn: (row) => row.productName ?? '',
    header: 'Item',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Product', value: row.original.productName ?? '—', strong: true },
          { label: 'Location', value: row.original.locationName ?? '—' },
        ]}
      />
    ),
  },
  {
    id: 'expiry',
    accessorFn: (row) => row.expiryDate ?? '',
    header: 'Expiry',
    cell: ({ row }) => <span className="tabular-nums">{tableDate(row.original.expiryDate)}</span>,
  },
  {
    // Quantity group: sorts by on-hand quantity, as the old On hand column did.
    id: 'onHand',
    accessorFn: (row) => Number(row.quantityOnHand),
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
    id: 'status',
    accessorFn: (row) => statusOf(STOCK_LOT_STATUS, row.status).label,
    header: 'Status',
    cell: ({ row }) => {
      const status = statusOf(STOCK_LOT_STATUS, row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
];

/** Stock lot expiry alerts (ERP list template). Window, totals and the sweep are unchanged. */
export function StockLotExpiryAlertsPage() {
  const page = useStockLotExpiryAlerts();
  const data = page.query.data;
  const toText = useCallback(
    (row: StockLotExpiryAlertRow) => `${row.batchNumber} ${row.productId} ${row.locationId}`,
    [],
  );
  const all = useMemo(() => data?.rows ?? NONE, [data?.rows]);
  const search = useClientSearch(all, toText);

  return (
    <ListPage
      title="Stock lot expiry alerts"
      description="Lots that expire within the look-ahead window, and lots already expired."
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/inventory/stock-lots">Stock lots</Link>
          </Button>
          <Button onClick={() => void page.sweep()} disabled={!page.canSweep}>
            Sweep expired
          </Button>
        </>
      }
      aboveTable={
        <SummaryStrip
          items={[
            {
              label: 'Near-expiry lots',
              value: data?.totals.nearExpiryCount ?? 0,
              tone: 'warning',
            },
            { label: 'Expired lots', value: data?.totals.expiredCount ?? 0, tone: 'danger' },
            { label: 'At-risk quantity', value: data?.totals.atRiskQuantity ?? '0' },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Stock lot expiry alerts"
        tableId="inventory-stock-lot-expiry"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={search.rows}
        loading={page.query.isLoading}
        refreshing={page.query.isFetching && !page.query.isLoading}
        error={page.query.error ? 'Expiry alerts could not be loaded.' : null}
        onRetry={page.query.refetch}
        columnToggle
        emptyTitle={search.searching ? 'No lots match this search' : 'No near-expiry lots'}
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search batch, product, location',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          >
            <div className="flex items-center gap-2">
              <Label
                htmlFor="expiry-days-ahead"
                className="text-muted-foreground text-xs whitespace-nowrap"
              >
                Days ahead
              </Label>
              <Input
                id="expiry-days-ahead"
                type="number"
                min={DAYS_AHEAD.min}
                max={DAYS_AHEAD.max}
                value={page.daysAhead}
                onChange={(event) => page.setDaysAhead(Number(event.target.value))}
                className="w-20 tabular-nums"
              />
            </div>
          </FilterBar>
        }
      />
    </ListPage>
  );
}
