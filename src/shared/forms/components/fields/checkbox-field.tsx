import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field';
import { describedBy } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import type { CheckboxFieldConfig, ResolvedFieldProps } from '../../types/form-field';

export function CheckboxField({
  field,
  disabled,
  readOnly,
}: ResolvedFieldProps<CheckboxFieldConfig<FieldValues>>) {
  const id = useId();
  const { control } = useFormContext();
  const { field: input, fieldState } = useController({ name: field.name, control });
  const error = fieldState.error?.message;
  return (
    <Field orientation="horizontal" data-invalid={Boolean(error)} className={spanClass(field.span)}>
      <Checkbox
        id={id}
        ref={input.ref}
        name={input.name}
        checked={Boolean(input.value)}
        onCheckedChange={(checked) => input.onChange(checked === true)}
        onBlur={input.onBlur}
        disabled={disabled || readOnly}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, field.description, error)}
      />
      <FieldContent>
        <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
        {field.description ? (
          <FieldDescription id={`${id}-description`}>{field.description}</FieldDescription>
        ) : null}
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
      </FieldContent>
    </Field>
  );
}
