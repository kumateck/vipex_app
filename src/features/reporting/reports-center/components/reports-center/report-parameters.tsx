import { Button } from '@/components/ui/button';
import { FilterBar } from '@/shared/layout';
import type { ReportFiltersState } from '../../hooks/use-report-filters';
import type { ReportKey, ReportOptions } from '../../types/reports-center.types';
import { reportFilterFields } from '../../utils/report-meta';
import { ReportFilterControl } from './report-filter-control';
import { ReportPicker } from './report-picker';

interface ReportParametersProps {
  filters: ReportFiltersState;
  options: ReportOptions;
  /** Reports offered in the hub's picker; omit on a single-report route. */
  reports?: readonly ReportKey[];
  /** Shown under the picker on the hub: what the chosen report covers. */
  description?: string;
  loading: boolean;
}

/** Report parameters with the Load button (the template's parameters card). */
export function ReportParameters({
  filters,
  options,
  reports,
  description,
  loading,
}: ReportParametersProps) {
  const fields = reportFilterFields(filters.activeReport);
  const hasSearch = fields.some((field) => field.kind === 'employeeSearch');
  const { values, setFilter } = filters;

  return (
    <div className="space-y-3">
      {reports ? (
        <div className="flex flex-wrap items-end gap-3">
          <ReportPicker
            value={filters.activeReport}
            reports={reports}
            onChange={filters.setActiveReport}
          />
          {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <FilterBar
          search={
            hasSearch
              ? {
                  value: values.employeeSearch,
                  onChange: (value) => setFilter('employeeSearch', value),
                  placeholder: 'Employee name, number, phone...',
                }
              : undefined
          }
        >
          {fields.map((field) => (
            <ReportFilterControl
              key={`${field.kind}-${'label' in field ? field.label : ''}`}
              field={field}
              values={values}
              setFilter={setFilter}
              options={options}
            />
          ))}
        </FilterBar>
        <Button
          onClick={filters.load}
          disabled={loading || options.deliveryOptionsLoading || !filters.hasPendingChanges}
        >
          Load report
        </Button>
      </div>
      {options.deliveryOptionsLoading ? (
        <p role="status" className="text-muted-foreground text-xs">
          Loading delivery filters…
        </p>
      ) : options.retryDeliveryOptions ? (
        <div role="alert" className="text-destructive flex items-center gap-2 text-sm">
          Could not load delivery filters.
          <Button variant="outline" size="sm" onClick={options.retryDeliveryOptions}>
            Retry
          </Button>
        </div>
      ) : null}
      {!filters.applied ? (
        <p className="text-muted-foreground text-xs">Select filters and click Load report.</p>
      ) : null}
    </div>
  );
}
