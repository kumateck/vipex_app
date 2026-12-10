import type { ReactNode } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';

interface FieldFrameProps {
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/** Label, control, help text and error for one field, wired for screen readers. */
export function FieldFrame({
  id,
  label,
  description,
  error,
  required,
  className,
  children,
}: FieldFrameProps) {
  return (
    <Field data-invalid={Boolean(error)} className={className}>
      <FieldLabel id={`${id}-label`} htmlFor={id}>
        {label}
        {required ? (
          <span className="text-destructive -ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </FieldLabel>
      {children}
      {description ? (
        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
      ) : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

/** `aria-describedby` for a control inside `FieldFrame`. */
export function describedBy(id: string, description?: string, error?: string) {
  const ids = [description ? `${id}-description` : null, error ? `${id}-error` : null].filter(
    Boolean,
  );
  return ids.length ? ids.join(' ') : undefined;
}
