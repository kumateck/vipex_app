import { useId } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  SelectContent as SearchableSelectContent,
  SelectItem as SearchableSelectItem,
} from '@/components/ui/select-searchable';
import { FieldFrame, describedBy } from '../field-frame';
import { spanClass } from '../../utils/field-state';
import type { ResolvedFieldProps, SelectFieldConfig } from '../../types/form-field';

/** Lists longer than this get a search box unless the field says otherwise. */
const SEARCH_THRESHOLD = 8;

export function SelectField({
  field,
  disabled,
  readOnly,
}: ResolvedFieldProps<SelectFieldConfig<FieldValues>>) {
  const id = useId();
  const { control } = useFormContext();
  const { field: input, fieldState } = useController({ name: field.name, control });
  const error = fieldState.error?.message;
  const value = (input.value as string | null | undefined) ?? '';
  const searchable = field.searchable ?? field.options.length > SEARCH_THRESHOLD;
  const Content = searchable ? SearchableSelectContent : SelectContent;
  const Item = searchable ? SearchableSelectItem : SelectItem;
  return (
    <FieldFrame
      id={id}
      label={field.label}
      description={field.description}
      error={error}
      required={field.required && !readOnly}
      className={spanClass(field.span)}
    >
      <Select
        name={input.name}
        value={value}
        onValueChange={(next) => {
          // Radix can emit '' while options mount; only a real option changes the value.
          if (field.options.some((option) => option.value === next)) input.onChange(next);
        }}
        onOpenChange={(open) => {
          if (!open) input.onBlur();
        }}
        disabled={disabled || readOnly || field.loading}
      >
        <SelectTrigger
          id={id}
          ref={input.ref}
          className="w-full"
          aria-required={field.required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, field.description, error)}
        >
          <SelectValue placeholder={field.loading ? 'Loading…' : (field.placeholder ?? 'Select')} />
        </SelectTrigger>
        <Content>
          {field.options.map((option) => (
            <Item key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </Item>
          ))}
        </Content>
      </Select>
    </FieldFrame>
  );
}
