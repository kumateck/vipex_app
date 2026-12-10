import type { useAccountingReportRouteData } from '../hooks/use-accounting-report-route-data';

type ReportData = ReturnType<typeof useAccountingReportRouteData>;

/** The query behind the report on screen, for the in-page error panel and Retry. */
export function activeReportQuery(data: ReportData) {
  switch (data.reportMode) {
    case 'trial-balance':
      return data.trialBalance;
    case 'income-statement':
      return data.incomeStatement;
    case 'profit-loss':
      return data.profitLoss;
    case 'balance-sheet':
      return data.balanceSheet;
    case 'cash-flow':
      return data.cashFlow;
    case 'monthly-branch-summary':
      return data.monthlyBranchSummary;
    default:
      return data.accountStatement;
  }
}
