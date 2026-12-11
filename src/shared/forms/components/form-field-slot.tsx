import { memo } from 'react';
import type { FieldValues } from 'react-hook-form';
import type { FormFieldConfig } from '../types/form-field';
import { CheckboxField } from './fields/checkbox-field';
import { CustomField } from './fields/custom-field';
import { DateField } from './fields/date-field';
import { NumberField } from './fields/number-field';
import { SelectField } from './fields/select-field';
import { TextField } from './fields/text-field';
import { TextareaField } from './fields/textarea-field';

interface FormFieldSlotProps {
  field: FormFieldConfig<FieldValues>;
  disabled: boolean;
  readOnly: boolean;
}

/** Picks the renderer for a field type. Memoised: fields only re-render for their own state. */
export const FormFieldSlot = memo(function FormFieldSlot({
  field,
  disabled,
  readOnly,
}: FormFieldSlotProps) {
  switch (field.type) {
    case 'text':
    case 'email':
    case 'tel':
    case 'password':
      return <TextField field={field} disabled={disabled} readOnly={readOnly} />;
    case 'number':
    case 'currency':
      return <NumberField field={field} disabled={disabled} readOnly={readOnly} />;
    case 'textarea':
      return <TextareaField field={field} disabled={disabled} readOnly={readOnly} />;
    case 'select':
      return <SelectField field={field} disabled={disabled} readOnly={readOnly} />;
    case 'checkbox':
      return <CheckboxField field={field} disabled={disabled} readOnly={readOnly} />;
    case 'date':
    case 'datetime':
    case 'date-range':
      return <DateField field={field} disabled={disabled} readOnly={readOnly} />;
    case 'custom':
      return <CustomField field={field} disabled={disabled} readOnly={readOnly} />;
  }
});
