import { CATALOG_REPORT_DEFS, isCatalogReport } from '../catalog';
import type { ReportKey } from '../types/reports-center.types';
import { REPORT_FILTER_FIELDS } from './report-filter-fields';
import { REPORT_LABELS } from './report-labels';

/** Display name of any report, live or catalog. */
export function reportLabel(key: ReportKey) {
  return isCatalogReport(key) ? CATALOG_REPORT_DEFS[key].label : REPORT_LABELS[key];
}

/** Parameters any report offers, in display order. */
export function reportFilterFields(key: ReportKey) {
  return isCatalogReport(key) ? CATALOG_REPORT_DEFS[key].filters : REPORT_FILTER_FIELDS[key];
}
