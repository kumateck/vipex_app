import { Button } from '@/components/ui/button';
import type { SetReportFilter } from '../../hooks/use-report-filters';
import { reportPeriods } from '../../utils/report-period';

/** Buttons that set the report's date range to a common day or month. */
export function ReportPeriodPresets({
  from,
  to,
  setFilter,
}: {
  from: string;
  to: string;
  setFilter: SetReportFilter;
}) {
  return (
    <div role="group" aria-label="Period" className="flex flex-wrap gap-1">
      {reportPeriods().map((period) => {
        const selected = period.from === from && period.to === to;
        return (
          <Button
            key={period.label}
            type="button"
            variant={selected ? 'secondary' : 'outline'}
            aria-pressed={selected}
            onClick={() => {
              setFilter('from', period.from);
              setFilter('to', period.to);
            }}
          >
            {period.label}
          </Button>
        );
      })}
    </div>
  );
}
