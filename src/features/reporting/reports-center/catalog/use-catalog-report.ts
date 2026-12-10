import { useMemo } from 'react';
import { useGetCatalogReportQuery } from '../../api/report-catalog.api';
import type { CatalogReportKey } from '../types/catalog-report-key';
import type { ReportContext, ReportResult } from '../types/reports-center.types';
import { queryState } from '../hooks/reports/report-hook-helpers';
import { CATALOG_REPORT_DEFS } from './catalog-reports';
import { catalogFilterLabels, catalogParams, missingRequired } from './catalog-params';

const REQUIRED_LABELS = {
  employeeId: 'an employee',
  payrollCycleId: 'a payroll cycle',
  customerId: 'a customer',
} as const;

/** Loads and shapes any catalog report; which one comes from the active report key. */
export function useCatalogReport(context: ReportContext): ReportResult {
  const def = CATALOG_REPORT_DEFS[context.draft.reportKey as CatalogReportKey];
  const { applied } = context;
  const missing = applied ? missingRequired(def, applied) : false;
  const query = useGetCatalogReportQuery(
    { key: def.key, params: applied ? catalogParams(def, applied) : {} },
    { skip: !applied || missing },
  );
  const data = missing ? undefined : query.data;
  const view = useMemo(() => def.build(data?.rows ?? []), [def, data]);
  const summary = data?.truncated
    ? [...view.summary, { label: 'Rows shown', value: `First ${data.rowLimit.toLocaleString()}` }]
    : view.summary;
  const requiredLabel = (def.required ?? []).map((name) => REQUIRED_LABELS[name]).join(' and ');

  return {
    title: def.label,
    description: def.description,
    generatedAt: data?.generatedAt,
    filters: catalogFilterLabels(def, context),
    summary,
    sections: view.sections,
    ...queryState(query),
    emptyMessage: missing ? `Choose ${requiredLabel}, then load the report.` : def.emptyMessage,
    csvFilename: `${def.key}-report.csv`,
  };
}
