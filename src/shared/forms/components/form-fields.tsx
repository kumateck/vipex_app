import { useWatch, type FieldValues } from 'react-hook-form';
import { cn } from '@/lib/utils';
import type { FormFieldConfig, FormMode } from '../types/form-field';
import {
  hasConditions,
  isFieldDisabled,
  isFieldReadOnly,
  isFieldVisible,
} from '../utils/field-state';
import { FormFieldSlot } from './form-field-slot';
import { UnsavedChangesPrompt } from './unsaved-changes-prompt';

export interface FormFieldsProps<TValues extends FieldValues> {
  fields: readonly FormFieldConfig<TValues>[];
  mode?: FormMode;
  /** Grid columns from the `md` breakpoint; phones always get one column. */
  columns?: 1 | 2 | 3;
  /** Disables every field, e.g. while saving. */
  disabled?: boolean;
  className?: string;
}

interface FieldGridProps<TValues extends FieldValues> extends FormFieldsProps<TValues> {
  values: TValues | undefined;
}

const COLUMNS = { 1: '', 2: 'md:grid-cols-2', 3: 'md:grid-cols-2 lg:grid-cols-3' } as const;

function FieldGrid<TValues extends FieldValues>({
  fields,
  mode = 'create',
  columns = 2,
  disabled = false,
  className,
  values,
}: FieldGridProps<TValues>) {
  return (
    <div className={cn('grid min-w-0 grid-cols-1 gap-layout', COLUMNS[columns], className)}>
      {fields.map((field) =>
        isFieldVisible(field, values) ? (
          <FormFieldSlot
            key={field.name}
            field={field as FormFieldConfig<FieldValues>}
            disabled={disabled || isFieldDisabled(field, values)}
            readOnly={isFieldReadOnly(field, mode)}
          />
        ) : null,
      )}
    </div>
  );
}

function WatchedFieldGrid<TValues extends FieldValues>(props: FormFieldsProps<TValues>) {
  const values = useWatch() as TValues;
  return <FieldGrid {...props} values={values} />;
}

/**
 * Renders a list of field configs on a responsive grid. Use inside `<FormProvider>` (or
 * `EntityForm`), one per `FormSection`. Only forms with `visibleWhen` / `disabledWhen` watch values.
 * Registers the form with the app-wide leave guard (outside view mode).
 */
export function FormFields<TValues extends FieldValues>(props: FormFieldsProps<TValues>) {
  return (
    <>
      <UnsavedChangesPrompt enabled={props.mode !== 'view'} />
      {hasConditions(props.fields) ? (
        <WatchedFieldGrid {...props} />
      ) : (
        <FieldGrid {...props} values={undefined} />
      )}
    </>
  );
}
