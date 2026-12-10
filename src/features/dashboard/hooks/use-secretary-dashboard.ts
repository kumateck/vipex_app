import { useMemo } from 'react';
import {
  useGetDeliveryPerformanceReportQuery,
  useGetParcelStatusSummaryReportQuery,
  useGetToBePaidOutstandingReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated } from '../utils/dashboard-queries';
import { formatMoneyPsw, formatPercent } from '../utils/formatters';
import { useDashboardScope } from './use-dashboard-scope';

const DAY_MS = 1000 * 60 * 60 * 24;

/** Secretary dashboard data: parcels by destination, delivery pipeline, uncollected parcels. */
export function useSecretaryDashboard() {
  const scope = useDashboardScope();
  const { permissions, skip, from, to, branchId } = scope;
  const canViewParcels = permissions.has(PermissionKeys.CanViewReportParcelsStatusSummary);
  const canViewDelivery = permissions.has(PermissionKeys.CanViewReportParcelsDeliveryPerformance);
  const canViewOutstanding = permissions.has(PermissionKeys.CanViewReportCashToBePaidOutstanding);

  const parcelStatus = useGetParcelStatusSummaryReportQuery(
    { branchId, from, to },
    { skip: skip || !canViewParcels },
  );
  const deliveryPerformance = useGetDeliveryPerformanceReportQuery(
    { branchId, riderUserId: null, from, to },
    { skip: skip || !canViewDelivery },
  );
  const outstanding = useGetToBePaidOutstandingReportQuery(
    { sourceBranchId: null, destinationBranchId: branchId, from, to },
    { skip: skip || !canViewOutstanding },
  );
  const state = combineDashboardQueries([parcelStatus, deliveryPerformance, outstanding]);

  const delivery = deliveryPerformance.data?.totals;
  const owed = outstanding.data?.totals;
  const deliveryRate = delivery?.deliveries ? (delivery.delivered ?? 0) / delivery.deliveries : 0;

  const statusRows = parcelStatus.data?.rows;
  const topDestinations = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of statusRows ?? []) {
      const key = row.destinationBranchName ?? 'Unknown';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, parcels]) => ({ name, parcels }))
      .sort((a, b) => b.parcels - a.parcels)
      .slice(0, 5);
  }, [statusRows]);

  const outstandingRows = outstanding.data?.rows;
  const agedParcels = useMemo(() => {
    const now = Date.now();
    return (outstandingRows ?? []).filter(
      (row) => Math.floor((now - new Date(row.createdAt).getTime()) / DAY_MS) >= 7,
    ).length;
  }, [outstandingRows]);

  const metrics = [
    {
      label: 'Parcels in Scope',
      value: gated(canViewParcels, parcelStatus.data?.totals.parcels ?? 0),
    },
    { label: 'Delivery Success', value: gated(canViewDelivery, formatPercent(deliveryRate)) },
    { label: 'Uncollected (Outstanding)', value: gated(canViewOutstanding, owed?.parcels ?? 0) },
    { label: 'Aged Outstanding (7+ days)', value: gated(canViewOutstanding, agedParcels) },
    {
      label: 'Outstanding Value',
      value: gated(canViewOutstanding, formatMoneyPsw(owed?.outstandingPsw)),
    },
    {
      label: 'Delivery Fees Collected',
      value: gated(canViewDelivery, formatMoneyPsw(delivery?.amountPaidPsw)),
    },
  ];
  const deliveryStatusData = [
    { label: 'Deliveries', value: delivery?.deliveries ?? 0 },
    { label: 'Delivered', value: delivery?.delivered ?? 0 },
    { label: 'Out for Delivery', value: delivery?.outForDelivery ?? 0 },
    { label: 'Returned', value: delivery?.returnedToOffice ?? 0 },
  ];
  const destinationMixData = topDestinations.map((item) => ({
    label: item.name,
    value: item.parcels,
  }));
  const destinationRows = topDestinations.map((item, index) => ({
    label: `${index + 1}. ${item.name}`,
    value: item.parcels,
  }));
  const serviceRows = [
    { label: 'Deliveries', value: gated(canViewDelivery, delivery?.deliveries ?? 0) },
    { label: 'Delivered', value: gated(canViewDelivery, delivery?.delivered ?? 0) },
    { label: 'Out for delivery', value: gated(canViewDelivery, delivery?.outForDelivery ?? 0) },
    { label: 'Returned to office', value: gated(canViewDelivery, delivery?.returnedToOffice ?? 0) },
    {
      label: 'To-be-paid planned',
      value: gated(canViewOutstanding, formatMoneyPsw(owed?.plannedToBePaidPsw)),
    },
  ];

  return {
    scope,
    ...state,
    metrics,
    deliveryStatusData,
    destinationMixData,
    destinationRows,
    serviceRows,
  };
}
