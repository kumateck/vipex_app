import { useMemo } from 'react';
import {
  useGetBranchProfitabilityReportQuery,
  useGetCreditExposureReportQuery,
  useGetDailyCashConfirmationReportQuery,
  useGetDeliveryPerformanceReportQuery,
  useGetParcelStatusSummaryReportQuery,
  useGetShiftRevenueReportQuery,
  useGetToBePaidOutstandingReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated } from '../utils/dashboard-queries';
import { formatMoneyPsw, formatPercent } from '../utils/formatters';
import { branchLeaderboardRows, topBranchesByProfit } from '../utils/top-branches';
import { useDashboardScope } from './use-dashboard-scope';

/** Admin dashboard data: parcels, delivery, revenue, profitability, credit and cash exceptions. */
export function useAdminDashboard() {
  const scope = useDashboardScope();
  const { permissions, skip, from, to, branchId, locationId } = scope;
  const has = (key: string) => permissions.has(key);
  const canViewParcel = has(PermissionKeys.CanViewReportParcelsStatusSummary);
  const canViewDelivery = permissions.has(PermissionKeys.CanViewReportParcelsDeliveryPerformance);
  const canViewShiftRevenue = has(PermissionKeys.CanViewReportCashierRevenue);
  const canViewProfitability = has(PermissionKeys.CanViewReportBranchProfitSummary);
  const canViewCredit = has(PermissionKeys.CanViewReportCustomersCreditSummary);
  const canViewOutstanding = has(PermissionKeys.CanViewReportCashToBePaidOutstanding);
  const canViewCash = has(PermissionKeys.CanReadAccounting);

  const parcelStatus = useGetParcelStatusSummaryReportQuery(
    { branchId, from, to },
    { skip: skip || !canViewParcel },
  );
  const deliveryPerformance = useGetDeliveryPerformanceReportQuery(
    { branchId, riderUserId: null, from, to },
    { skip: skip || !canViewDelivery },
  );
  const shiftRevenue = useGetShiftRevenueReportQuery(
    { branchId, locationId, from, to, shiftSessionId: null },
    { skip: skip || !canViewShiftRevenue },
  );
  const branchProfitability = useGetBranchProfitabilityReportQuery(
    { branchId, from, to },
    { skip: skip || !canViewProfitability },
  );
  const creditExposure = useGetCreditExposureReportQuery(
    { branchId, agingBucket: null },
    { skip: skip || !canViewCredit },
  );
  const outstanding = useGetToBePaidOutstandingReportQuery(
    { sourceBranchId: branchId, destinationBranchId: null, from, to },
    { skip: skip || !canViewOutstanding },
  );
  const cashConfirmations = useGetDailyCashConfirmationReportQuery(
    { branchId, from, to, status: null },
    { skip: skip || !canViewCash },
  );
  const state = combineDashboardQueries([
    parcelStatus,
    deliveryPerformance,
    shiftRevenue,
    branchProfitability,
    creditExposure,
    outstanding,
    cashConfirmations,
  ]);

  const delivery = deliveryPerformance.data?.totals;
  const deliveryRate = delivery?.deliveries ? (delivery.delivered ?? 0) / delivery.deliveries : 0;
  const undelivered = Math.max((delivery?.deliveries ?? 0) - (delivery?.delivered ?? 0), 0);
  const credit = creditExposure.data?.totals;
  const cash = cashConfirmations.data?.totals;

  const profitRows = branchProfitability.data?.rows;
  const topBranches = useMemo(() => topBranchesByProfit(profitRows), [profitRows]);
  const cashRows = cashConfirmations.data?.rows;
  const cashExceptionCount = useMemo(
    () =>
      (cashRows ?? []).filter(
        (row) => Number(row.shortagePsw ?? 0) > 0 || Number(row.overagePsw ?? 0) > 0,
      ).length,
    [cashRows],
  );

  const metrics = [
    { label: 'Parcels', value: gated(canViewParcel, parcelStatus.data?.totals.parcels ?? 0) },
    { label: 'Delivery Success', value: gated(canViewDelivery, formatPercent(deliveryRate)) },
    {
      label: 'Shift Revenue (Net)',
      value: gated(canViewShiftRevenue, formatMoneyPsw(shiftRevenue.data?.totals.netPsw)),
    },
    {
      label: 'Branch Net Profit',
      value: gated(
        canViewProfitability,
        formatMoneyPsw(branchProfitability.data?.totals.netProfitPsw),
      ),
    },
    {
      label: 'Credit Exposure',
      value: gated(canViewCredit, formatMoneyPsw(credit?.outstandingPsw)),
    },
    {
      label: 'To-Be-Paid Outstanding',
      value: gated(canViewOutstanding, formatMoneyPsw(outstanding.data?.totals.outstandingPsw)),
    },
  ];
  const topBranchChartData = topBranches.map((row) => ({
    label: row.branchName,
    value: Math.round(Number(row.netProfitPsw ?? 0) / 100),
  }));
  const exceptionChartData = [
    { label: 'Undelivered', value: undelivered },
    { label: 'Cash Exceptions', value: cashExceptionCount },
    { label: 'Credit Customers', value: credit?.customers ?? 0 },
  ];
  const topBranchRows = branchLeaderboardRows(topBranches);
  const exceptionRows = [
    { label: 'Undelivered parcels', value: gated(canViewDelivery, undelivered) },
    { label: 'Cash exception lines', value: gated(canViewCash, cashExceptionCount) },
    { label: 'Total shortage', value: gated(canViewCash, formatMoneyPsw(cash?.shortagePsw)) },
    { label: 'Total overage', value: gated(canViewCash, formatMoneyPsw(cash?.overagePsw)) },
    { label: 'Credit customers', value: gated(canViewCredit, credit?.customers ?? 0) },
  ];

  return {
    scope,
    ...state,
    metrics,
    topBranchChartData,
    exceptionChartData,
    topBranchRows,
    exceptionRows,
  };
}
