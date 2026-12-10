import type { PersonalAnalyticsReport } from '@/shared/reporting';
import type { PersonalAnalyticsData } from '../types/analytics-data.types';

const toMajor = (psw: number) => Math.round(psw / 100);

/** Personal figures for the page; takings by method in cedis for the chart. */
export function toPersonalAnalytics(report: PersonalAnalyticsReport): PersonalAnalyticsData {
  return {
    parcels: report.parcels,
    takings: {
      payments: report.takings.payments,
      grossPsw: report.takings.grossPsw,
      byMethod: report.takings.byMethod
        .filter((row) => row.grossPsw > 0)
        .map((row) => ({ label: row.label, value: toMajor(row.grossPsw) })),
    },
    shifts: report.shifts,
    deliveries: report.deliveries,
    calls: report.calls,
  };
}
