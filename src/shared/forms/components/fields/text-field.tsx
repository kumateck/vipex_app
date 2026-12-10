import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { FieldFrame, describedBy } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import type { ResolvedFieldProps, TextFieldConfig } from '../../types/form-field';

export function TextField({
  field,
  disabled,
  readOnly,
}: ResolvedFieldProps<TextFieldConfig<FieldValues>>) {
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
      <Input
        id={id}
        ref={input.ref}
        name={input.name}
        type={field.type}
        value={(input.value as string | null | undefined) ?? ''}
        onChange={(event) =>
          input.onChange(field.normalize ? field.normalize(event.target.value) : event.target.value)
        }
        onBlur={input.onBlur}
        placeholder={readOnly ? undefined : field.placeholder}
        autoComplete={field.autoComplete}
        inputMode={field.inputMode}
        maxLength={field.maxLength}
        disabled={disabled}
        readOnly={readOnly}
        aria-required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, field.description, error)}
      />
    </FieldFrame>
  );
}
