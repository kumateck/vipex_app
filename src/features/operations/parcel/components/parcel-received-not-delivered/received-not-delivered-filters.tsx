import type { DateRange } from 'react-day-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import { RECEIVED_NOT_DELIVERED_STATUSES } from './constants';

export function ReceivedRangeFilter({
  value,
  onChange,
}: {
  value?: DateRange;
  onChange: (value: DateRange | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium">Received between</span>
      <DateRangePicker value={value} onChange={onChange} placeholder="Any received date" />
    </div>
  );
}

export function ReceivedStatusFilter({
  value,
  onChange,
}: {
  value?: number;
  onChange: (value: number | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id="received-status-label" className="text-sm font-medium">
        Current status
      </span>
      <Select
        value={value === undefined ? 'all' : String(value)}
        onValueChange={(next) => onChange(next === 'all' ? undefined : Number(next))}
      >
        <SelectTrigger className="w-64 max-w-full" aria-labelledby="received-status-label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All not delivered</SelectItem>
          {RECEIVED_NOT_DELIVERED_STATUSES.map((status) => (
            <SelectItem key={status} value={String(status)}>
              {parcelStatusLabel(status)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
