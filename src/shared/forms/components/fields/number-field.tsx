import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { FieldFrame, describedBy } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import {
  formatNumberInput,
  parseNumberInput,
  sanitizeCurrencyInput,
} from '../../utils/number-value';
import type { NumberFieldConfig, ResolvedFieldProps } from '../../types/form-field';

export function NumberField({
  field,
  disabled,
  readOnly,
}: ResolvedFieldProps<NumberFieldConfig<FieldValues>>) {
  const id = useId();
  const { control } = useFormContext();
  const { field: input, fieldState } = useController({ name: field.name, control });
  const error = fieldState.error?.message;
  const isCurrency = field.type === 'currency';
  const numberInput = (
    <Input
      id={id}
      ref={input.ref}
      name={input.name}
      type={isCurrency ? 'text' : 'number'}
      inputMode="decimal"
      value={formatNumberInput(input.value)}
      onChange={(event) =>
        input.onChange(
          isCurrency
            ? sanitizeCurrencyInput(event.target.value)
            : parseNumberInput(event.target.value),
        )
      }
      onBlur={input.onBlur}
      min={isCurrency ? undefined : field.min}
      max={isCurrency ? undefined : field.max}
      step={isCurrency ? undefined : field.step}
      placeholder={readOnly ? undefined : field.placeholder}
      disabled={disabled}
      readOnly={readOnly}
      className={isCurrency ? 'pl-12 tabular-nums' : 'tabular-nums'}
      aria-required={field.required}
      aria-invalid={Boolean(error)}
      aria-describedby={describedBy(id, field.description, error)}
    />
  );
  return (
    <FieldFrame
      id={id}
      label={field.label}
      description={field.description}
      error={error}
      required={field.required && !readOnly}
      className={spanClass(field.span)}
    >
      {isCurrency ? (
        <div className="relative">
          <span
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm"
          >
            {field.currency ?? 'GH₵'}
          </span>
          {numberInput}
        </div>
      ) : (
        numberInput
      )}
    </FieldFrame>
  );
}
