import { format } from 'date-fns';
import { DatePicker } from '@/components/ui/date-picker';

const toDate = (value: string) => (value ? new Date(`${value}T00:00:00`) : undefined);
const toValue = (date: Date | undefined) => (date ? format(date, 'yyyy-MM-dd') : '');

/** From / To date pickers for an audit report's FilterBar. */
export function AuditDateRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}) {
  return (
    <>
      <DatePicker
        className="w-44"
        date={toDate(from)}
        onDateChange={(date) => onFromChange(toValue(date))}
        placeholder="Select start date"
      />
      <DatePicker
        className="w-44"
        date={toDate(to)}
        onDateChange={(date) => onToChange(toValue(date))}
        placeholder="Select end date"
      />
    </>
  );
}
