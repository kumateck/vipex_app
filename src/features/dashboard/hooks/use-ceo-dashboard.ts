import { useMemo } from 'react';
import {
  useGetCashFlowReportQuery,
  useGetIncomeStatementReportQuery,
  useGetProfitLossReportQuery,
} from '@/features/accounting/api';
import {
  useGetBranchProfitabilityReportQuery,
  useGetCreditExposureReportQuery,
  useGetDeliveryPerformanceReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated } from '../utils/dashboard-queries';
import { formatMoneyPsw, formatPercent } from '../utils/formatters';
import { branchLeaderboardRows, topBranchesByProfit } from '../utils/top-branches';
import { useDashboardScope } from './use-dashboard-scope';

const toMajor = (psw: number | null | undefined) => Math.round(Number(psw ?? 0) / 100);

/** CEO dashboard data: income, profit, cash flow, branch profitability, credit and delivery. */
export function useCeoDashboard() {
  const scope = useDashboardScope();
  const { permissions, skip, from, to, branchId, locationId } = scope;
  const canReadAccounting = permissions.has(PermissionKeys.CanReadAccounting);
  const canViewProfitability = permissions.has(PermissionKeys.CanViewReportBranchProfitSummary);
  const canViewCredit = permissions.has(PermissionKeys.CanViewReportCustomersCreditSummary);
  const canViewDelivery = permissions.has(PermissionKeys.CanViewReportParcelsDeliveryPerformance);

  const accountingParams = {
    from,
    to,
    branchId: branchId ?? undefined,
    locationId: locationId ?? undefined,
  };
  const accountingSkip = { skip: skip || !canReadAccounting };
  const incomeStatement = useGetIncomeStatementReportQuery(accountingParams, accountingSkip);
  const profitLoss = useGetProfitLossReportQuery(accountingParams, accountingSkip);
  const cashFlow = useGetCashFlowReportQuery(accountingParams, accountingSkip);
  const branchProfitability = useGetBranchProfitabilityReportQuery(
    { branchId, from, to },
    { skip: skip || !canViewProfitability },
  );
  const creditExposure = useGetCreditExposureReportQuery(
    { branchId, agingBucket: null },
    { skip: skip || !canViewCredit },
  );
  const deliveryPerformance = useGetDeliveryPerformanceReportQuery(
    { branchId, riderUserId: null, from, to },
    { skip: skip || !canViewDelivery },
  );
  const state = combineDashboardQueries([
    incomeStatement,
    profitLoss,
    cashFlow,
    branchProfitability,
    creditExposure,
    deliveryPerformance,
  ]);

  const income = incomeStatement.data?.totals.totalIncomePsw;
  const netProfit = profitLoss.data?.totals.netProfitPsw;
  const cashNet = cashFlow.data?.totals.netChangeInCashPsw;
  const credit = creditExposure.data?.totals;
  const delivery = deliveryPerformance.data?.totals;
  const deliveryRate = delivery?.deliveries ? (delivery.delivered ?? 0) / delivery.deliveries : 0;
  const profitRows = branchProfitability.data?.rows;
  const topBranches = useMemo(() => topBranchesByProfit(profitRows), [profitRows]);

  const metrics = [
    { label: 'Revenue', value: gated(canReadAccounting, formatMoneyPsw(income)) },
    { label: 'Net Profit', value: gated(canReadAccounting, formatMoneyPsw(netProfit)) },
    { label: 'Cash Flow Net', value: gated(canReadAccounting, formatMoneyPsw(cashNet)) },
    {
      label: 'Credit Exposure',
      value: gated(canViewCredit, formatMoneyPsw(credit?.outstandingPsw)),
    },
    { label: 'Delivery Performance', value: gated(canViewDelivery, formatPercent(deliveryRate)) },
    {
      label: 'Branch Net Profit',
      value: gated(
        canViewProfitability,
        formatMoneyPsw(branchProfitability.data?.totals.netProfitPsw),
      ),
    },
  ];
  const executiveChartData = [
    { label: 'Revenue', value: toMajor(income) },
    { label: 'Net Profit', value: toMajor(netProfit) },
    { label: 'Cash Flow', value: toMajor(cashNet) },
  ];
  const creditAgingChartData = [
    { label: 'Current', value: toMajor(credit?.currentPsw) },
    { label: '1-30', value: toMajor(credit?.bucket1To30Psw) },
    { label: '31-60', value: toMajor(credit?.bucket31To60Psw) },
    { label: '61-90', value: toMajor(credit?.bucket61To90Psw) },
    { label: '91+', value: toMajor(credit?.bucket91PlusPsw) },
  ];
  const riskRows = [
    { label: 'Credit customers', value: gated(canViewCredit, credit?.customers ?? 0) },
    {
      label: 'Current credit bucket',
      value: gated(canViewCredit, formatMoneyPsw(credit?.currentPsw)),
    },
    {
      label: '91+ day exposure',
      value: gated(canViewCredit, formatMoneyPsw(credit?.bucket91PlusPsw)),
    },
    { label: 'Deliveries', value: gated(canViewDelivery, delivery?.deliveries ?? 0) },
    { label: 'Delivered', value: gated(canViewDelivery, delivery?.delivered ?? 0) },
    { label: 'Out for delivery', value: gated(canViewDelivery, delivery?.outForDelivery ?? 0) },
  ];

  return {
    scope,
    ...state,
    metrics,
    executiveChartData,
    creditAgingChartData,
    leaderboardRows: branchLeaderboardRows(topBranches),
    riskRows,
  };
}
