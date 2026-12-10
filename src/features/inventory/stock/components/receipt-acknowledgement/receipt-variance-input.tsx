import { memo } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { CustomFieldRenderProps, SelectOption } from '@/shared/forms';

interface ReceiptVarianceInputProps extends CustomFieldRenderProps {
  unitName: string;
  unitOptions: SelectOption[];
}

/** A variance quantity with its unit beside it, under one label (damaged or missing). */
export const ReceiptVarianceInput = memo(function ReceiptVarianceInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  disabled,
  unitName,
  unitOptions,
}: ReceiptVarianceInputProps) {
  const { control } = useFormContext();
  const { field: unit } = useController({ name: unitName, control });
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <Input
        id={id}
        name={name}
        placeholder="0"
        aria-invalid={invalid}
        disabled={disabled}
        value={(value as string | undefined) ?? ''}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
      <Select value={unit.value as string} onValueChange={unit.onChange} disabled={disabled}>
        <SelectTrigger id={unitName}>
          <SelectValue placeholder="Select unit" />
        </SelectTrigger>
        <SelectContent>
          {unitOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});
