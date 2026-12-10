import type { CatalogReportKey } from '../types/catalog-report-key';
import type { ReportSection, ReportSummaryItem } from '../types/reports-center.types';
import type { ReportFilterField } from '../utils/report-filter-fields';

export type CatalogRequiredParam = 'employeeId' | 'payrollCycleId' | 'customerId';

/** What a catalog report shows, built from the rows its endpoint returned. */
export interface CatalogReportView {
  summary: ReportSummaryItem[];
  sections: ReportSection[];
}

/**
 * One report served by `GET /reports/catalog/<key>`. Rows are typed per report; the server
 * query in `src/server/features/reporting/report-catalog/areas` is the source of their fields.
 */
export interface CatalogReportDef<TRow = Record<string, unknown>> {
  key: CatalogReportKey;
  /** Page title and print file name. */
  label: string;
  description: string;
  /** The report's `CanViewReport*` permission (same key as the route and the endpoint). */
  permission: string;
  filters: readonly ReportFilterField[];
  /** Parameters that must be chosen before the report runs. */
  required?: readonly CatalogRequiredParam[];
  build: (rows: TRow[]) => CatalogReportView;
  emptyMessage: string;
}

/** Types a report's rows while storing it with the others. */
export function defineCatalogReport<TRow>(def: CatalogReportDef<TRow>): CatalogReportDef {
  return def as unknown as CatalogReportDef;
}
