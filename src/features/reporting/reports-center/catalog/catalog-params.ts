import type { ReportContext, ReportLoadFilters } from '../types/reports-center.types';
import { optionName } from '../utils/report-format';
import { branchFilter, dateFilters } from '../hooks/reports/report-hook-helpers';
import type { CatalogReportDef } from './catalog.types';

/** Query string for the report: only the parameters it offers, and only those chosen. */
export function catalogParams(def: CatalogReportDef, filters: ReportLoadFilters) {
  const params: Record<string, string> = {};
  const set = (name: string, value: string | null) => {
    if (value) params[name] = value;
  };
  for (const field of def.filters) {
    if (field.kind === 'branch') set('branchId', filters.branchId);
    else if (field.kind === 'department') set('departmentId', filters.departmentId);
    else if (field.kind === 'employee') set('employeeId', filters.employeeId);
    else if (field.kind === 'customer') set('customerId', filters.customerId);
    else if (field.kind === 'payrollCycle') set('payrollCycleId', filters.payrollCycleId);
    else if (field.kind === 'dateRange') {
      set('from', filters.from);
      set('to', filters.to);
    }
  }
  return params;
}

/** True when a parameter the report needs has not been chosen. */
export function missingRequired(def: CatalogReportDef, filters: ReportLoadFilters) {
  return (def.required ?? []).some((name) => !filters[name]);
}

/** Parameter labels for the print header, in the order the report offers them. */
export function catalogFilterLabels(def: CatalogReportDef, context: ReportContext) {
  const { draft, options } = context;
  return def.filters.flatMap((field) => {
    switch (field.kind) {
      case 'branch':
        return [branchFilter(context, field.label)];
      case 'department':
        return [
          {
            label: 'Department',
            value: optionName(options.departments, draft.departmentId, 'All departments'),
          },
        ];
      case 'employee':
        return [
          {
            label: 'Employee',
            value: optionName(options.employees, draft.employeeId, 'All employees'),
          },
        ];
      case 'customer':
        return [
          {
            label: 'Customer',
            value: optionName(options.customers, draft.customerId, 'All customers'),
          },
        ];
      case 'payrollCycle':
        return [
          {
            label: 'Payroll cycle',
            value: optionName(options.payrollCycles, draft.payrollCycleId, '-'),
          },
        ];
      case 'dateRange':
        return dateFilters(context);
      default:
        return [];
    }
  });
}
