import type {
  BranchProfitabilityReport,
  ShiftRevenueReport,
} from '@/features/reporting/api/reporting.api';
import type { ParcelAnalyticsReport } from '@/shared/reporting';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type {
  CashAnalyticsData,
  ParcelAnalyticsData,
  ProfitAnalyticsData,
  TrendPoint,
} from '../types/analytics-data.types';

const TOP_BRANCHES = 5;
const toMajor = (psw: number | null | undefined) => Math.round(Number(psw ?? 0) / 100);

function dayLabel(day: string) {
  const date = new Date(`${day}T00:00:00`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function topBy<T>(rows: readonly T[], value: (row: T) => number, label: (row: T) => string) {
  return rows
    .toSorted((a, b) => value(b) - value(a))
    .slice(0, TOP_BRANCHES)
    .map<TrendPoint>((row) => ({ label: label(row), value: value(row) }));
}

/** Parcel figures for the page. `received` comes from the same report run on destination. */
export function toParcelAnalytics(
  sent: ParcelAnalyticsReport,
  received: ParcelAnalyticsReport | undefined,
): ParcelAnalyticsData {
  const { totals } = sent;
  return {
    booked: totals.parcels,
    received: received ? received.totals.parcels : null,
    delivered: totals.delivered,
    inTransit: totals.inTransit,
    awaitingPickup: totals.awaitingPickup,
    returned: totals.returned,
    cancelled: totals.cancelled,
    uncollected7Days: totals.uncollected7Days,
    completionRatePercent: totals.completionRate,
    averageAgeDays: totals.averageAgeDays,
    averageReceiptHours: totals.averageBookingToReceiptHours,
    volumeGrowthPercent: sent.volumeGrowthPct,
    trend: sent.trend.map((point) => ({ label: dayLabel(point.day), value: point.parcels })),
    statusBreakdown: sent.statuses
      .filter((row) => row.parcels > 0)
      .map((row) => ({ label: parcelStatusLabel(row.status), value: row.parcels })),
    topBranchesByVolume: topBy(
      sent.branches,
      (row) => row.parcels,
      (row) => row.branchName,
    ),
    branchCompletion: topBy(
      sent.branches,
      (row) => Math.round(row.completionRate * 10) / 10,
      (row) => row.branchName,
    ),
    branchCount: sent.branches.length,
  };
}

/** Cash figures for the page, from the shift revenue report. */
export function toCashAnalytics(report: ShiftRevenueReport): CashAnalyticsData {
  const { totals } = report;
  return {
    grossPsw: totals.grossPsw,
    netPsw: totals.netPsw,
    taxPsw: totals.taxPsw,
    transactions: totals.transactionCount,
    sessions: totals.sessions,
    paymentSplit: [
      { label: 'Cash', value: toMajor(totals.cashPsw) },
      { label: 'Mobile money', value: toMajor(totals.mobileMoneyPsw) },
      { label: 'Credit', value: toMajor(totals.creditPsw) },
    ].filter((point) => point.value > 0),
    amounts: [
      { label: 'Gross', value: toMajor(totals.grossPsw) },
      { label: 'Net', value: toMajor(totals.netPsw) },
      { label: 'Tax', value: toMajor(totals.taxPsw) },
    ],
    rows: report.rows.map((row) => ({
      id: row.id,
      date: row.actualStartTime ?? row.scheduledStartTime,
      cashierName: row.cashierName,
      branchName: row.branchName,
      transactions: row.transactionCount,
      grossPsw: row.grossPsw,
    })),
  };
}

/** Income, profit and income per branch, from the branch profitability report. */
export function toProfitAnalytics(report: BranchProfitabilityReport): ProfitAnalyticsData {
  return {
    incomePsw: report.totals.incomePsw,
    netProfitPsw: report.totals.netProfitPsw,
    revenueByBranch: topBy(
      report.rows,
      (row) => toMajor(row.incomePsw),
      (row) => row.branchName,
    ),
  };
}
