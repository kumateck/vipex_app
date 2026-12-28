import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReportPage } from '@/shared/layout';
import { DailyCashierSalesFilters } from './daily-cashier-sales-filters';
import { DailyCashierSalesPrintDocument } from './daily-cashier-sales-print-document';
import { DailyCashierSalesResultFilter } from './daily-cashier-sales-result-filter';
import { DailyCashierSalesRouteSummaryTable } from './daily-cashier-sales-route-summary-table';
import { DailyCashierSalesSummary } from './daily-cashier-sales-summary';
import { DailyCashierSalesToBePaidTable } from './daily-cashier-sales-tobepaid-table';
import { DailyCashierSalesTransactionsTable } from './daily-cashier-sales-transactions-table';
import { useDailyCashierSales } from './use-daily-cashier-sales';

/** Daily Cashier Sales on the report template: parameters, key figures, routes and payments. */
export function DailyCashierSalesPage() {
  const sales = useDailyCashierSales();
  const printableRowCount =
    sales.activeReportTab === 'tobepaid'
      ? (sales.report?.toBePaidRows.length ?? 0)
      : (sales.report?.transactions.length ?? 0);

  return (
    <ReportPage
      title="Daily Cashier Sales"
      description="Daily sales by session with sender, receiver, and delivery cashier breakdown."
      actions={
        <Button
          onClick={() => void sales.handlePrintReport()}
          disabled={!sales.report || printableRowCount === 0}
          variant="outline"
        >
          Print
        </Button>
      }
      filters={
        <div className="space-y-3">
          <DailyCashierSalesFilters
            date={sales.date}
            setDate={sales.setDate}
            branchId={sales.branchId}
            setBranchId={sales.setBranchId}
            locationId={sales.locationId}
            setLocationId={sales.setLocationId}
            cashierType={sales.cashierType}
            setCashierType={sales.setCashierType}
            cashierUserId={sales.cashierUserId}
            setCashierUserId={sales.setCashierUserId}
            canSelectCashier={sales.canSelectCashier}
            isHeadOffice={sales.isHeadOffice}
            effectiveBranchId={sales.effectiveBranchId}
            branchName={sales.user?.branch?.name ?? 'My branch'}
            locationName={sales.user?.location?.name ?? sales.user?.locationName ?? 'My location'}
            userFullname={sales.user?.fullname ?? 'My sales'}
            branchOptions={sales.branchOptions}
            locationOptions={sales.locationOptions}
            cashierOptions={sales.cashierOptions}
            isCashierOptionsFetching={sales.isCashierOptionsFetching}
          />
          {sales.isOptionsError ? (
            <div role="alert" className="text-destructive flex items-center gap-2 text-sm">
              Branches and locations could not be loaded.
              <Button size="sm" variant="outline" onClick={sales.retryOptions}>
                Retry
              </Button>
            </div>
          ) : null}
          <Button
            onClick={sales.handleLoadReport}
            disabled={
              sales.isFetching || !sales.hasPendingFilterChanges || !sales.hasRequiredFilters
            }
          >
            Load report
          </Button>
        </div>
      }
      hasRun={!sales.isUninitialized}
      error={sales.error}
      onRetry={sales.retry}
    >
      {sales.report ? (
        <DailyCashierSalesResultFilter
          value={sales.moduleFilter}
          onChange={sales.setModuleFilter}
        />
      ) : null}
      <DailyCashierSalesSummary report={sales.report} />
      {sales.report && sales.activeReportTab === 'payments' ? (
        <DailyCashierSalesRouteSummaryTable routes={sales.routeSummary} />
      ) : null}
      <Tabs
        value={sales.activeReportTab}
        onValueChange={(value) => sales.setActiveReportTab(value as typeof sales.activeReportTab)}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="tobepaid">To Be Paid</TabsTrigger>
        </TabsList>
        <TabsContent value="payments">
          <DailyCashierSalesTransactionsTable report={sales.report} isFetching={sales.isFetching} />
        </TabsContent>
        <TabsContent value="tobepaid">
          <DailyCashierSalesToBePaidTable report={sales.report} isFetching={sales.isFetching} />
        </TabsContent>
      </Tabs>
      <DailyCashierSalesPrintDocument
        printRef={sales.printRef}
        companyName={sales.user?.company?.name ?? 'Company'}
        generatedAt={sales.report?.generatedAt ?? new Date().toISOString()}
        filters={sales.filters}
        report={sales.report}
        routeSummary={sales.routeSummary}
        activeTab={sales.activeReportTab}
      />
    </ReportPage>
  );
}
