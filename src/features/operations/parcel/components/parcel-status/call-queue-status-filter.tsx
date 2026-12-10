import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CALLABLE_PARCEL_STATUSES } from '@/shared/shipments/call-center-attempt';
import { callQueueStatusLabel } from './utils';

export function CallQueueStatusFilter({
  value,
  onChange,
}: {
  value?: number;
  onChange: (value: number | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id="call-queue-status-label" className="text-sm font-medium">
        Parcel status
      </span>
      <Select
        value={value === undefined ? 'all' : String(value)}
        onValueChange={(status) => onChange(status === 'all' ? undefined : Number(status))}
      >
        <SelectTrigger className="w-64 max-w-full" aria-labelledby="call-queue-status-label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All parcel statuses</SelectItem>
          {CALLABLE_PARCEL_STATUSES.map((status) => (
            <SelectItem key={status} value={String(status)}>
              {callQueueStatusLabel(status)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
