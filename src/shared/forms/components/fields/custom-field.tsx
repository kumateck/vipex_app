import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { FieldFrame } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import type { CustomFieldConfig, ResolvedFieldProps } from '../../types/form-field';

/** Renders a feature-supplied control inside the standard label, help text and error frame. */
export function CustomField({
  field,
  disabled,
  readOnly,
}: ResolvedFieldProps<CustomFieldConfig<FieldValues>>) {
  const id = useId();
  const { control } = useFormContext();
  const { field: input, fieldState } = useController({ name: field.name, control });
  const error = fieldState.error?.message;
  return (
    <FieldFrame
      id={id}
      label={field.label}
      description={field.description}
      error={error}
      required={field.required && !readOnly}
      className={spanClass(field.span)}
    >
      {field.render({
        id,
        name: input.name,
        value: input.value,
        onChange: input.onChange,
        onBlur: input.onBlur,
        error,
        invalid: Boolean(error),
        disabled,
        readOnly,
      })}
    </FieldFrame>
  );
}
