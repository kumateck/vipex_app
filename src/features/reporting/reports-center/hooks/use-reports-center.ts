import { useMemo } from 'react';
import { deliveryOptionsForBranch } from '../utils/delivery-options';
import type { ReportKey } from '../types/reports-center.types';
import { useReportAccess } from './use-report-access';
import { useReportFilters } from './use-report-filters';
import { useReportOptions } from './use-report-options';

/** Reports the user may run, the active report and its parameters, and the parameter choices. */
export function useReportsCenter(initialReport: ReportKey, standalone: boolean) {
  const { access, availableReports } = useReportAccess(initialReport, standalone);
  const filters = useReportFilters(initialReport, availableReports);
  const options = useReportOptions(
    filters.activeReport === 'delivery-performance' && access.deliveryPerformance,
  );
  const filterOptions = useMemo(
    () =>
      filters.activeReport === 'delivery-performance'
        ? deliveryOptionsForBranch(options, filters.draft.branchId)
        : options,
    [options, filters.activeReport, filters.draft.branchId],
  );
  return { access, availableReports, filters, options, filterOptions };
}

export type ReportsCenterState = ReturnType<typeof useReportsCenter>;
