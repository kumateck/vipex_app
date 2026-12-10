import { ClientDataTable } from '@/shared/datatable';
import type { CashierSalesRouteSummary } from './daily-cashier-sales-route-summary';
import { useCashierRouteColumns } from './use-daily-cashier-sales-columns';

const getRowId = (row: CashierSalesRouteSummary) =>
  `${row.sourceBranchId}:${row.destinationBranchId}`;

export function DailyCashierSalesRouteSummaryTable({
  routes,
}: {
  routes: CashierSalesRouteSummary[];
}) {
  const columns = useCashierRouteColumns();
  return (
    <section className="space-y-2" aria-label="Sales by Route">
      <div>
        <h2 className="text-sm font-semibold">Sales by Route</h2>
        <p className="text-muted-foreground text-xs">
          Payments grouped by parcel source and destination. Cash and non-cash amounts are included
          in the total (non-cash includes credit); unpaid To Be Paid balances are excluded.
        </p>
      </div>
      <ClientDataTable
        label="Sales by Route"
        tableId="daily-cashier-sales-routes"
        columns={columns}
        getRowId={getRowId}
        rows={routes}
        initialPageSize={10}
        emptyTitle="No collected payments for these filters."
      />
    </section>
  );
}
