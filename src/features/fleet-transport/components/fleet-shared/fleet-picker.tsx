import { memo } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';

export interface FleetPickerOption {
  value: string;
  label: string;
}

interface Props {
  /** Accessible name, for example "Part". */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly FleetPickerOption[];
  className?: string;
}

/** A searchable select with no "All" option, for lists that load one record's history. */
export const FleetPicker = memo(function FleetPicker({
  label,
  placeholder,
  value,
  onChange,
  options,
  className = 'w-72',
}: Props) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
});

/** Row limits offered where the old pages had a free number box (1 to 1000). */
export const LIMIT_OPTIONS: FleetPickerOption[] = ['50', '100', '200', '300', '500', '1000'].map(
  (value) => ({ value, label: `Up to ${value} rows` }),
);

const dayOptions = (values: readonly number[]) =>
  values.map((value) => ({ value: String(value), label: `${value} days` }));

/** Look-back windows for fleet dashboards (days). */
export const WINDOW_DAY_OPTIONS = dayOptions([7, 14, 30, 60, 90, 180, 365]);
