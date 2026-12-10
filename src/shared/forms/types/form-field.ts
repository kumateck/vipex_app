import type { ReactNode } from 'react';
import type { FieldPath, FieldValues } from 'react-hook-form';

/** `create` and `edit` render editable fields; `view` renders every field read-only. */
export type FormMode = 'create' | 'edit' | 'view';

/** How many grid columns a field spans: 1 (default), 2, or the whole row. */
export type FieldSpan = 1 | 2 | 'full';

interface FieldBase<TValues extends FieldValues> {
  name: FieldPath<TValues>;
  label: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  span?: FieldSpan;
  /** Hide the field unless this returns true. Hidden fields keep their value. */
  visibleWhen?: (values: TValues) => boolean;
  /** Disable the field while this returns true. */
  disabledWhen?: (values: TValues) => boolean;
  /** Modes in which this field is read-only, e.g. `['edit']` for a code that cannot change. */
  readOnlyIn?: readonly FormMode[];
}

export interface TextFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'text' | 'email' | 'tel' | 'password';
  placeholder?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'decimal' | 'numeric' | 'tel' | 'email';
  maxLength?: number;
  /** Rewrites each keystroke, e.g. keep digits only. */
  normalize?: (value: string) => string;
}

/**
 * `number` stores `number | null` (empty is `null`). `currency` stores a decimal string such as
 * `"12.50"` (empty is `""`) so money never becomes a float; it shows the currency prefix.
 */
export interface NumberFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'number' | 'currency';
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  /** Prefix for `currency`, defaults to `GH₵`. */
  currency?: string;
}

export interface TextareaFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'textarea';
  placeholder?: string;
  rows?: number;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** Stores the option's `value` string (empty string when nothing is chosen). */
export interface SelectFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'select';
  options: readonly SelectOption[];
  placeholder?: string;
  loading?: boolean;
  /** Search box in the list. Defaults to on when there are more than 8 options. */
  searchable?: boolean;
}

export interface CheckboxFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'checkbox';
}

/** VIPEX `DatePicker`; stores `Date | undefined`. */
export interface DateFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'date';
  placeholder?: string;
}

/** VIPEX `DateTimePicker`; stores `Date | undefined`. */
export interface DateTimeFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'datetime';
  placeholder?: string;
  minuteStep?: number;
  minDateTime?: Date;
}

/** VIPEX `DateRangePicker`; stores `{ from, to } | undefined`. */
export interface DateRangeFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'date-range';
  placeholder?: string;
}

/** What a `custom` field's `render` receives: the controlled value plus the resolved state. */
export interface CustomFieldRenderProps {
  /** Put on the control so the label points at it. */
  id: string;
  name: string;
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  error?: string;
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
}

/**
 * Escape hatch for a control the builder has no type for (for example a search-as-you-type
 * product picker). The builder still owns the label, required mark, help text and error.
 */
export interface CustomFieldConfig<TValues extends FieldValues> extends FieldBase<TValues> {
  type: 'custom';
  render: (props: CustomFieldRenderProps) => ReactNode;
}

export type FormFieldConfig<TValues extends FieldValues> =
  | TextFieldConfig<TValues>
  | NumberFieldConfig<TValues>
  | TextareaFieldConfig<TValues>
  | SelectFieldConfig<TValues>
  | CheckboxFieldConfig<TValues>
  | DateFieldConfig<TValues>
  | DateTimeFieldConfig<TValues>
  | DateRangeFieldConfig<TValues>
  | CustomFieldConfig<TValues>;

/** What every field renderer receives once mode and conditions are resolved. */
export interface ResolvedFieldProps<TConfig> {
  field: TConfig;
  disabled: boolean;
  readOnly: boolean;
}
