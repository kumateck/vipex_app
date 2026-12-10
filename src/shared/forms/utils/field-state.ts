import type { FieldValues } from 'react-hook-form';
import type { FieldSpan, FormFieldConfig, FormMode } from '../types/form-field';

export function hasConditions<TValues extends FieldValues>(
  fields: readonly FormFieldConfig<TValues>[],
): boolean {
  return fields.some((field) => field.visibleWhen || field.disabledWhen);
}

export function isFieldVisible<TValues extends FieldValues>(
  field: FormFieldConfig<TValues>,
  values: TValues | undefined,
): boolean {
  return !field.visibleWhen || (values !== undefined && field.visibleWhen(values));
}

export function isFieldReadOnly<TValues extends FieldValues>(
  field: FormFieldConfig<TValues>,
  mode: FormMode,
): boolean {
  return mode === 'view' || Boolean(field.readOnlyIn?.includes(mode));
}

export function isFieldDisabled<TValues extends FieldValues>(
  field: FormFieldConfig<TValues>,
  values: TValues | undefined,
): boolean {
  if (field.disabled) return true;
  return Boolean(field.disabledWhen && values !== undefined && field.disabledWhen(values));
}

const SPAN_CLASS: Record<Exclude<FieldSpan, 1>, string> = {
  2: 'md:col-span-2',
  full: 'col-span-full',
};

export function spanClass(span: FieldSpan | undefined): string | undefined {
  return span && span !== 1 ? SPAN_CLASS[span] : undefined;
}

/** Text shown for an empty value in view mode. */
export const EMPTY_VALUE = '—';
