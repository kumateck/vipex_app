import { describe, expect, it } from 'bun:test';
import type {
  BranchProfitabilityReport,
  ShiftRevenueReport,
} from '@/features/reporting/api/reporting.api';
import type { ParcelAnalyticsMetrics, ParcelAnalyticsReport } from '@/shared/reporting';
import { toCashAnalytics, toParcelAnalytics, toProfitAnalytics } from './analytics-data';

const metrics = (parcels: number, completionRate = 50): ParcelAnalyticsMetrics => ({
  parcels,
  delivered: Math.round(parcels / 2),
  inTransit: 1,
  awaitingPickup: 2,
  returned: 3,
  cancelled: 4,
  uncollected7Days: 5,
  chargePsw: 0,
  receiverOutstandingPsw: 0,
  completionRate,
  averageAgeDays: 1.5,
  averageBookingToReceiptHours: null,
});

const report = (parcels: number): ParcelAnalyticsReport => ({
  filters: { from: '2026-12-01', to: '2026-12-02', basis: 'source' },
  generatedAt: '',
  totals: metrics(parcels),
  previousParcels: 10,
  volumeGrowthPct: 20,
  statuses: [
    { ...metrics(8), status: 0, share: 80 },
    { ...metrics(0), status: 1, share: 0 },
  ],
  branches: [1, 6, 3, 9, 4, 2].map((n) => ({
    ...metrics(n, n * 10),
    branchId: `b${n}`,
    branchName: `B${n}`,
    statuses: {},
  })),
  branchOptions: [],
  trend: [{ day: '2026-12-01', parcels: 7 }],
  aging: [],
});

describe('analytics figures', () => {
  it('maps the parcel report and keeps received from the destination run', () => {
    const data = toParcelAnalytics(report(12), report(9));
    expect(data.booked).toBe(12);
    expect(data.received).toBe(9);
    expect(data.volumeGrowthPercent).toBe(20);
    expect(data.statusBreakdown).toHaveLength(1);
    expect(data.topBranchesByVolume.map((p) => p.label)).toEqual(['B9', 'B6', 'B4', 'B3', 'B2']);
    expect(data.branchCompletion[0]).toEqual({ label: 'B9', value: 90 });
    expect(data.trend[0]?.value).toBe(7);
    expect(toParcelAnalytics(report(1), undefined).received).toBeNull();
  });

  it('maps shift revenue to cedi charts and drops empty payment methods', () => {
    const cash = toCashAnalytics({
      filters: {},
      generatedAt: '',
      totals: {
        sessions: 1,
        transactionCount: 4,
        grossPsw: 10_000,
        netPsw: 9_000,
        taxPsw: 1_000,
        cashPsw: 6_000,
        mobileMoneyPsw: 4_000,
        creditPsw: 0,
      },
      rows: [],
    } as ShiftRevenueReport);
    expect(cash.paymentSplit).toEqual([
      { label: 'Cash', value: 60 },
      { label: 'Mobile money', value: 40 },
    ]);
    expect(cash.amounts[0]).toEqual({ label: 'Gross', value: 100 });
  });

  it('ranks branches by income', () => {
    const profit = toProfitAnalytics({
      filters: {},
      generatedAt: '',
      totals: { branches: 2, incomePsw: 30_000, expensePsw: 0, netProfitPsw: 25_000 },
      rows: [
        {
          branchId: 'a',
          branchName: 'A',
          incomePsw: 10_000,
          expensePsw: 0,
          netProfitPsw: 0,
          lineCount: 1,
        },
        {
          branchId: 'b',
          branchName: 'B',
          incomePsw: 20_000,
          expensePsw: 0,
          netProfitPsw: 0,
          lineCount: 1,
        },
      ],
    } satisfies BranchProfitabilityReport);
    expect(profit.revenueByBranch).toEqual([
      { label: 'B', value: 200 },
      { label: 'A', value: 100 },
    ]);
  });
});
