import { Button } from '@/components/ui/button';
import { ReportPage } from '@/shared/layout';
import { useAccountingReportRouteData } from '../hooks/use-accounting-report-route-data';
import { useReportExportConfig } from '../hooks/use-report-export-config';
import { REPORT_META, type AccountingRouteReportKey } from '../types/accounting-report-route.types';
import { activeReportQuery } from '../utils/active-report-query';
import { useAuthStore } from '@/stores/auth-store';
import { downloadAccountingCsv, printHtml } from '../utils/report-export';
import { ReportFiltersCard } from './report-filters-card';
import { ReportResults } from './report-results';

/** An accounting report on the report template: Export/Print, parameters, then the results. */
export function AccountingReportView({
  report,
  companyId,
  defaultBranchId,
  defaultLocationId,
}: {
  report: AccountingRouteReportKey;
  companyId: string;
  defaultBranchId: string;
  defaultLocationId: string;
}) {
  const companyName = useAuthStore((s) => s.user?.company?.name) ?? null;
  const generatedBy = useAuthStore((s) => s.user?.fullname) ?? null;
  const data = useAccountingReportRouteData({
    report,
    companyId,
    defaultBranchId,
    defaultLocationId,
  });

  const incomeRows =
    data.reportMode === 'income-statement'
      ? (data.incomeStatement.data?.income ?? [])
      : (data.profitLoss.data?.income ?? []);
  const expenseRows =
    data.reportMode === 'income-statement'
      ? (data.incomeStatement.data?.expenses ?? [])
      : (data.profitLoss.data?.expenses ?? []);

  const exportConfig = useReportExportConfig({
    report,
    reportMode: data.reportMode,
    trialBalanceRows: data.trialBalance.data?.rows ?? [],
    incomeRows,
    expenseRows,
    balanceAssets: data.balanceSheet.data?.assets ?? [],
    balanceLiabilities: data.balanceSheet.data?.liabilities ?? [],
    balanceEquity: data.balanceSheet.data?.equity ?? [],
    cashFlow: data.cashFlow.data ?? null,
    monthlyBranches: data.monthlyBranchSummary.data?.branches ?? [],
    monthlyIncomeRows: data.monthlyBranchSummary.data?.incomeRows ?? [],
    monthlyExpenseRows: data.monthlyBranchSummary.data?.expenseRows ?? [],
    accountStatementRows: (data.accountStatement.data?.rows ?? []).map((row) => ({
      entryDate: row.entryDate,
      memo: row.memo ?? null,
      branchName: row.branchName ?? null,
      locationName: row.locationName ?? null,
      debitPsw: row.debitPsw,
      creditPsw: row.creditPsw,
      runningBalancePsw: row.runningBalancePsw,
    })),
  });
  const query = activeReportQuery(data);
  const exportContext = {
    companyName,
    generatedBy,
    dateFrom: data.appliedFilters?.dateFrom ?? null,
    dateTo: data.appliedFilters?.dateTo ?? null,
  };

  return (
    <ReportPage
      title={REPORT_META[report].title}
      description="These reports are generated from posted journal lines, so they stay aligned with confirmed accounting activity rather than raw operational entries."
      actions={
        <>
          <Button
            variant="outline"
            disabled={!data.appliedFilters}
            onClick={() =>
              downloadAccountingCsv(
                exportConfig.filename,
                exportConfig.title,
                exportConfig.sections,
                exportContext,
              )
            }
          >
            Export CSV
          </Button>
          <Button
            variant="outline"
            disabled={!data.appliedFilters}
            onClick={() => void printHtml(exportConfig.title, exportConfig.sections, exportContext)}
          >
            Print
          </Button>
        </>
      }
      filters={
        <div className="space-y-3">
          <ReportFiltersCard
            accountId={data.accountId}
            accounts={data.accounts}
            appliedFilters={data.appliedFilters}
            branchId={data.branchId}
            branchOptions={data.branchOptions}
            dateFrom={data.dateFrom}
            dateTo={data.dateTo}
            locationId={data.locationId}
            locationOptions={data.locationOptions}
            reportMode={data.reportMode}
            setAccountId={data.setAccountId}
            setBranchId={data.setBranchId}
            setDateFrom={data.setDateFrom}
            setDateTo={data.setDateTo}
            setLocationId={data.setLocationId}
          />
          <Button
            onClick={() =>
              data.setAppliedFilters({
                branchId: data.branchId,
                locationId: data.locationId,
                accountId: data.accountId,
                dateFrom: data.dateFrom,
                dateTo: data.dateTo,
              })
            }
            disabled={!data.hasPendingFilterChanges}
          >
            Load report
          </Button>
        </div>
      }
      hasRun={Boolean(data.appliedFilters)}
      error={query.error}
      onRetry={() => void query.refetch()}
    >
      <ReportResults data={data} report={report} />
    </ReportPage>
  );
}
