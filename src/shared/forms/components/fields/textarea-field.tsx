import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { Textarea } from '@/components/ui/textarea';
import { FieldFrame, describedBy } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import type { ResolvedFieldProps, TextareaFieldConfig } from '../../types/form-field';

export function TextareaField({
  field,
  disabled,
  readOnly,
}: ResolvedFieldProps<TextareaFieldConfig<FieldValues>>) {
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
      className={spanClass(field.span ?? 'full')}
    >
      <Textarea
        id={id}
        ref={input.ref}
        name={input.name}
        value={(input.value as string | null | undefined) ?? ''}
        onChange={(event) => input.onChange(event.target.value)}
        onBlur={input.onBlur}
        rows={field.rows ?? 3}
        placeholder={readOnly ? undefined : field.placeholder}
        disabled={disabled}
        readOnly={readOnly}
        aria-required={field.required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, field.description, error)}
      />
    </FieldFrame>
  );
}
