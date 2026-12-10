import type {
  DailyCashierSalesReport,
  DailyCashierSalesToBePaidRow,
} from '@/features/reporting/api/reporting.api';
import { ClientDataTable } from '@/shared/datatable';
import { useCashierToBePaidColumns } from './use-daily-cashier-sales-columns';

type DailyCashierSalesToBePaidTableProps = {
  report?: DailyCashierSalesReport;
  isFetching: boolean;
};

const getRowId = (row: DailyCashierSalesToBePaidRow) => row.parcelId;

/** Outstanding To Be Paid amounts created in the sending session. */
export function DailyCashierSalesToBePaidTable({
  report,
  isFetching,
}: DailyCashierSalesToBePaidTableProps) {
  const columns = useCashierToBePaidColumns();
  return (
    <section className="space-y-2" aria-label="To Be Paid">
      <div>
        <h2 className="text-sm font-semibold">To Be Paid</h2>
        <p className="text-muted-foreground text-xs">
          Outstanding amounts created in the sending session.
        </p>
      </div>
      <ClientDataTable
        label="To Be Paid"
        tableId="daily-cashier-sales-tobepaid"
        columns={columns}
        getRowId={getRowId}
        rows={report?.toBePaidRows}
        loading={isFetching && !report}
        refreshing={isFetching && Boolean(report)}
        columnToggle
        emptyTitle="No to-be-paid parcels found for the selected session filters."
      />
    </section>
  );
}
