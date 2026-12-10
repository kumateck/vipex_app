import { useMemo } from 'react';
import {
  useGetBalanceSheetReportQuery,
  useGetCashFlowReportQuery,
  useGetIncomeStatementReportQuery,
  useGetMonthlyBranchSummaryReportQuery,
  useGetTrialBalanceReportQuery,
} from '@/features/accounting/api';
import {
  useGetDailyCashConfirmationReportQuery,
  useGetExpenseByCategoryReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { ACCOUNTING_POSTING_PERMISSIONS } from '../utils/accountant-permissions';
import { combineDashboardQueries, gated } from '../utils/dashboard-queries';
import { formatMoneyPsw } from '../utils/formatters';
import { useDashboardScope } from './use-dashboard-scope';

const toMajor = (psw: number | null | undefined) => Math.round(Number(psw ?? 0) / 100);

/** Accountant dashboard data: cash confirmations, expenses and the accounting statements. */
export function useAccountantDashboard() {
  const scope = useDashboardScope();
  const { permissions, skip, from, to, branchId, locationId } = scope;
  const canRead = permissions.has(PermissionKeys.CanReadAccounting);
  const canPost = ACCOUNTING_POSTING_PERMISSIONS.some((key) => permissions.has(key));

  const params = { from, to, branchId: branchId ?? undefined, locationId: locationId ?? undefined };
  const options = { skip: skip || !canRead };
  const cashConfirmations = useGetDailyCashConfirmationReportQuery(
    { from, to, branchId, status: null },
    options,
  );
  const expenseByCategory = useGetExpenseByCategoryReportQuery(
    { from, to, branchId, status: null },
    options,
  );
  const trialBalance = useGetTrialBalanceReportQuery(params, options);
  const incomeStatement = useGetIncomeStatementReportQuery(params, options);
  const balanceSheet = useGetBalanceSheetReportQuery(params, options);
  const cashFlow = useGetCashFlowReportQuery(params, options);
  const monthlyBranchSummary = useGetMonthlyBranchSummaryReportQuery(params, options);
  const state = combineDashboardQueries([
    cashConfirmations,
    expenseByCategory,
    trialBalance,
    incomeStatement,
    balanceSheet,
    cashFlow,
    monthlyBranchSummary,
  ]);

  const cash = cashConfirmations.data?.totals;
  const expenses = expenseByCategory.data?.totals;
  const income = incomeStatement.data?.totals;
  const balance = balanceSheet.data?.totals;
  const trial = trialBalance.data?.totals;
  const trialBalanceGapPsw = Math.abs(Number(trial?.debitPsw ?? 0) - Number(trial?.creditPsw ?? 0));

  const summary = monthlyBranchSummary.data;
  const bestBranch = useMemo(() => {
    const totals = summary?.totals;
    const branches = summary?.branches ?? [];
    if (!totals || !branches.length) return null;
    return branches
      .map((branch) => ({
        branchName: branch.branchName,
        netPsw:
          Number(totals.incomeByBranch?.[branch.branchId] ?? 0) -
          Number(totals.expenseByBranch?.[branch.branchId] ?? 0),
      }))
      .sort((a, b) => b.netPsw - a.netPsw)[0];
  }, [summary]);

  const money = (psw: number | null | undefined) => gated(canRead, formatMoneyPsw(psw));
  const metrics = [
    { label: 'Net Profit', value: money(income?.netProfitPsw) },
    { label: 'Cash Net Change', value: money(cashFlow.data?.totals.netChangeInCashPsw) },
    { label: 'Trial Balance Gap', value: money(trialBalanceGapPsw) },
    { label: 'Expense Requests', value: gated(canRead, expenses?.requests ?? 0) },
    { label: 'Cash Confirmations', value: gated(canRead, cash?.confirmations ?? 0) },
    { label: 'Balance Sheet Assets', value: money(balance?.assetsPsw) },
  ];
  const financialChartData = [
    { label: 'Income', value: toMajor(income?.totalIncomePsw) },
    { label: 'Expense', value: toMajor(income?.totalExpensePsw) },
    { label: 'Net', value: toMajor(income?.netProfitPsw) },
  ];
  const balanceMixChartData = [
    { label: 'Assets', value: toMajor(balance?.assetsPsw) },
    { label: 'Liabilities', value: toMajor(balance?.liabilitiesPsw) },
    { label: 'Equity', value: toMajor(balance?.equityPsw) },
  ];
  const controlRows = [
    { label: 'Expected cash', value: money(cash?.expectedCashPsw) },
    { label: 'Counted cash', value: money(cash?.countedCashPsw) },
    { label: 'Shortage', value: money(cash?.shortagePsw) },
    { label: 'Overage', value: money(cash?.overagePsw) },
    { label: 'Expense approved', value: money(expenses?.approvedPsw) },
    { label: 'Expense posted', value: gated(canPost, formatMoneyPsw(expenses?.postedPsw)) },
  ];
  const ledgerRows = [
    { label: 'Total income', value: money(income?.totalIncomePsw) },
    { label: 'Total expenses', value: money(income?.totalExpensePsw) },
    { label: 'Liabilities', value: money(balance?.liabilitiesPsw) },
    { label: 'Equity', value: money(balance?.equityPsw) },
    { label: 'Best branch', value: gated(canRead, bestBranch?.branchName ?? '-') },
    { label: 'Best branch net', value: money(bestBranch?.netPsw ?? 0) },
  ];

  return {
    scope,
    ...state,
    metrics,
    financialChartData,
    balanceMixChartData,
    controlRows,
    ledgerRows,
  };
}
