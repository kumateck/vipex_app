import { useMemo } from 'react';
import type { DailyCashierSalesReport } from '@/features/reporting/api/reporting.api';
import { ClientDataTable } from '@/shared/datatable';
import type { DailyCashierSalesDisplayTransaction } from './daily-cashier-sales-types';
import { groupDeliveryCashierTransactions } from './daily-cashier-sales-utils';
import { useCashierTransactionColumns } from './use-daily-cashier-sales-columns';

type DailyCashierSalesTransactionsTableProps = {
  report?: DailyCashierSalesReport;
  isFetching: boolean;
};

const getRowId = (row: DailyCashierSalesDisplayTransaction) => row.paymentIds.join(':');

/** Payments of the loaded day, ordered by payment timestamp (delivery cashier lines grouped). */
export function DailyCashierSalesTransactionsTable({
  report,
  isFetching,
}: DailyCashierSalesTransactionsTableProps) {
  const transactions = useMemo(
    () => groupDeliveryCashierTransactions(report?.transactions ?? []),
    [report?.transactions],
  );
  const columns = useCashierTransactionColumns();

  return (
    <section className="space-y-2" aria-label="Transactions">
      <div>
        <h2 className="text-sm font-semibold">Transactions</h2>
        <p className="text-muted-foreground text-xs">Ordered by payment timestamp.</p>
      </div>
      <ClientDataTable
        label="Transactions"
        tableId="daily-cashier-sales-transactions"
        columns={columns}
        getRowId={getRowId}
        rows={transactions}
        loading={isFetching && !report}
        refreshing={isFetching && Boolean(report)}
        columnToggle
        emptyTitle="No sales found for the selected filters."
      />
    </section>
  );
}
