import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { DateRange } from 'react-day-picker';
import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { FieldFrame } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import type {
  DateFieldConfig,
  DateRangeFieldConfig,
  DateTimeFieldConfig,
  ResolvedFieldProps,
} from '../../types/form-field';

type AnyDateField =
  | DateFieldConfig<FieldValues>
  | DateTimeFieldConfig<FieldValues>
  | DateRangeFieldConfig<FieldValues>;

/** Date, date and time, or range: always the shared VIPEX pickers, never a native date input. */
export function DateField({ field, disabled, readOnly }: ResolvedFieldProps<AnyDateField>) {
  const id = useId();
  const { control } = useFormContext();
  const { field: input, fieldState } = useController({ name: field.name, control });
  const error = fieldState.error?.message;
  const locked = disabled || readOnly;
  const onChange = (value: Date | DateRange | undefined) => {
    input.onChange(value);
    input.onBlur();
  };
  return (
    <FieldFrame
      id={id}
      label={field.label}
      description={field.description}
      error={error}
      required={field.required && !readOnly}
      className={spanClass(field.span)}
    >
      <div
        id={id}
        ref={input.ref}
        tabIndex={-1}
        role="group"
        aria-labelledby={`${id}-label`}
        aria-invalid={Boolean(error)}
      >
        {field.type === 'date' ? (
          <DatePicker
            date={input.value as Date | undefined}
            onDateChange={onChange}
            placeholder={field.placeholder}
            disabled={locked}
          />
        ) : null}
        {field.type === 'datetime' ? (
          <DateTimePicker
            value={input.value as Date | undefined}
            onChange={onChange}
            placeholder={field.placeholder}
            minuteStep={field.minuteStep}
            minDateTime={field.minDateTime}
            disabled={locked}
          />
        ) : null}
        {field.type === 'date-range' ? (
          <DateRangePicker
            value={input.value as DateRange | undefined}
            onChange={onChange}
            placeholder={field.placeholder}
            disabled={locked}
          />
        ) : null}
      </div>
    </FieldFrame>
  );
}
