import { memo } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ReportKey } from '../../types/reports-center.types';
import { reportLabel } from '../../utils/report-meta';

/** Report chooser on the Reports Center hub (`/reports`). */
export const ReportPicker = memo(function ReportPicker({
  value,
  reports,
  onChange,
}: {
  value: ReportKey;
  reports: readonly ReportKey[];
  onChange: (report: ReportKey) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span aria-hidden="true" className="text-muted-foreground text-xs">
        Report
      </span>
      <Select value={value} onValueChange={(next) => onChange(next as ReportKey)}>
        <SelectTrigger aria-label="Report" className="w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {reports.map((report) => (
            <SelectItem key={report} value={report}>
              {reportLabel(report)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});
