import type { ReportKey } from '../types/reports-center.types';
import { useReportAccess } from './use-report-access';
import { useReportFilters } from './use-report-filters';
import { useReportOptions } from './use-report-options';

/** Reports the user may run, the active report and its parameters, and the parameter choices. */
export function useReportsCenter(initialReport: ReportKey, standalone: boolean) {
  const { access, availableReports } = useReportAccess(initialReport, standalone);
  const filters = useReportFilters(initialReport, availableReports);
  const options = useReportOptions(access.deliveryPerformance);
  return { access, availableReports, filters, options };
}

export type ReportsCenterState = ReturnType<typeof useReportsCenter>;
