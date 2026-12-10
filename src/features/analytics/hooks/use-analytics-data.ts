import { useMemo } from 'react';
import { combineDashboardQueries } from '@/features/dashboard/utils/dashboard-queries';
import {
  useGetBranchProfitabilityReportQuery,
  useGetShiftRevenueReportQuery,
} from '@/features/reporting/api/reporting.api';
import { useGetParcelAnalyticsQuery } from '@/features/reporting/parcel-analytics/services';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { AuthUser } from '@/stores/auth-store';
import { ANALYTICS_ALL, type AnalyticsResolvedScope } from '../types';
import { resolveAnalyticsDates } from '../utils/analytics-dates';
import { useGetPersonalAnalyticsQuery } from '../services';
import { toCashAnalytics, toParcelAnalytics, toProfitAnalytics } from '../utils/analytics-data';
import { toPersonalAnalytics } from '../utils/personal-analytics';

export type AnalyticsModules = Record<
  'basic' | 'operational' | 'financial' | 'branch' | 'global' | 'personal',
  boolean
>;

const picked = (value: string | undefined) =>
  value && value !== ANALYTICS_ALL ? value : undefined;

/** Live analytics figures for the applied scope, loaded only for modules the user can see. */
export function useAnalyticsData(
  scope: AnalyticsResolvedScope,
  modules: AnalyticsModules,
  user: AuthUser | null,
) {
  const permissions = new Set(user?.permissions ?? []);
  const canParcels = permissions.has(PermissionKeys.CanViewReportParcelsStatusSummary);
  const canCash = permissions.has(PermissionKeys.CanViewReportCashierRevenue);
  const canProfit = permissions.has(PermissionKeys.CanViewReportBranchProfitSummary);
  // The endpoint checks the current key only, not the legacy alias the module menu accepts.
  const canPersonal = permissions.has(PermissionKeys.CanViewPersonalAnalytics);
  const hasContext = Boolean(
    user?.company?.id && (scope.meta.mode === 'HEAD_OFFICE' || user?.branch?.id),
  );

  const { from, to } = resolveAnalyticsDates(scope.dateRange);
  const branchId = picked(scope.branchId);
  const locationId = picked(scope.locationId);
  const viewerKey = `${user?.id}:${user?.company?.id}:${user?.branch?.id}:${user?.branch?.type}`;
  const parcelArgs = { from, to, branchId, viewerKey };
  const needParcels = modules.basic || modules.operational || modules.branch || modules.global;
  const needReceived = modules.basic || modules.branch;

  const sent = useGetParcelAnalyticsQuery(
    { ...parcelArgs, basis: 'source' },
    { skip: !hasContext || !canParcels || !needParcels },
  );
  const received = useGetParcelAnalyticsQuery(
    { ...parcelArgs, basis: 'destination' },
    { skip: !hasContext || !canParcels || !needReceived },
  );
  const cash = useGetShiftRevenueReportQuery(
    { branchId: branchId ?? null, locationId: locationId ?? null, shiftSessionId: null, from, to },
    { skip: !hasContext || !canCash || !(modules.financial || modules.global) },
  );
  const profit = useGetBranchProfitabilityReportQuery(
    { branchId: branchId ?? null, from, to },
    { skip: !hasContext || !canProfit || !modules.global },
  );
  // Always the signed-in user's own work; the server ignores any other user.
  const personal = useGetPersonalAnalyticsQuery(
    { from, to, viewerKey },
    { skip: !user?.id || !user?.company?.id || !canPersonal || !modules.personal },
  );
  const state = combineDashboardQueries([sent, received, cash, profit, personal]);

  const sentData = sent.currentData;
  const receivedData = received.currentData;
  const parcels = useMemo(
    () => (sentData ? toParcelAnalytics(sentData, receivedData) : null),
    [sentData, receivedData],
  );
  const cashData = cash.currentData;
  const cashFigures = useMemo(() => (cashData ? toCashAnalytics(cashData) : null), [cashData]);
  const profitData = profit.currentData;
  const profitFigures = useMemo(
    () => (profitData ? toProfitAnalytics(profitData) : null),
    [profitData],
  );

  const personalData = personal.currentData;
  const personalFigures = useMemo(
    () => (personalData ? toPersonalAnalytics(personalData) : null),
    [personalData],
  );

  return {
    ...state,
    personal: { allowed: canPersonal, data: personalFigures },
    parcels: { allowed: canParcels, data: parcels },
    cash: { allowed: canCash, data: cashFigures },
    profit: { allowed: canProfit, data: profitFigures },
  };
}

export type AnalyticsData = ReturnType<typeof useAnalyticsData>;
