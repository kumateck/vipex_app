import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { parseDateInputValue, toDateInputValue } from '../../../reports-center/utils/report-format';
import type { Draft, PeriodControl } from '../../types';

const months = Array.from(
  { length: 12 },
  (_, i) =>
    [
      String(i + 1).padStart(2, '0'),
      new Date(2020, i, 1).toLocaleString('en', { month: 'long' }),
    ] as const,
);
const years = Array.from({ length: new Date().getFullYear() - 1999 }, (_, i) => {
  const year = String(new Date().getFullYear() - i);
  return [year, year] as const;
});

export function Choice({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: readonly (readonly [string, string])[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-muted-foreground text-xs">{label}</div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map(([id, name]) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function PeriodControls({ draft, parcels, transit, update }: PeriodControl) {
  const { mode } = draft;
  return (
    <>
      <Choice
        label="Period"
        value={mode}
        onChange={(v) => update({ mode: v as Draft['mode'] })}
        items={[
          ['day', 'Single date'],
          ['range', 'Date range'],
          ['month', 'Month'],
          ['year', 'Year'],
          ...(parcels ? [['through', 'Through date'] as const] : []),
        ]}
      />
      {mode === 'month' || mode === 'year' ? (
        <Choice
          label="Year"
          items={years}
          value={draft.year}
          onChange={(year) => update({ year })}
        />
      ) : null}
      {mode === 'month' ? (
        <Choice
          label="Month"
          items={months}
          value={draft.month}
          onChange={(month) => update({ month })}
        />
      ) : null}
      {mode === 'range' ? (
        <div className="space-y-1 sm:col-span-2">
          <div className="text-muted-foreground text-xs">Date range</div>
          <DateRangePicker
            value={{ from: parseDateInputValue(draft.from), to: parseDateInputValue(draft.to) }}
            onChange={(range) =>
              update({ from: toDateInputValue(range?.from), to: toDateInputValue(range?.to) })
            }
          />
        </div>
      ) : null}
      {mode === 'day' || mode === 'through' ? (
        <div className="space-y-1">
          <div className="text-muted-foreground text-xs">
            {mode === 'through'
              ? transit
                ? 'Dispatched on or before'
                : 'Received on or before'
              : 'Date'}
          </div>
          <DatePicker
            date={parseDateInputValue(draft.to)}
            onDateChange={(date) => update({ to: toDateInputValue(date) })}
          />
        </div>
      ) : null}
    </>
  );
}
