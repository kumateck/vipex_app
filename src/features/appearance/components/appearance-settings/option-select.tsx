import { memo } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { swatchFor } from '../../utils/color-swatches';

type Option<T extends string> = { value: T; label: string };

type OptionSelectProps<T extends string> = {
  id?: string;
  label: string;
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  /** Show a colour swatch before each option (base, theme and chart colours). */
  swatches?: boolean;
};

function OptionSelectInner<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  swatches = false,
}: OptionSelectProps<T>) {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        const match = options.find((option) => option.value === next);
        if (match) onChange(match.value);
      }}
    >
      <SelectTrigger id={id} aria-label={label} className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-[min(26rem,65dvh)]">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {swatches ? (
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: swatchFor(option.value) }}
              />
            ) : null}
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A compact select for a setting row. */
export const OptionSelect = memo(OptionSelectInner) as typeof OptionSelectInner;
