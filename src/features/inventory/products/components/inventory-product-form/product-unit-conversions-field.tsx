import { memo } from 'react';
import { Controller, useFormState } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { useProductUnitConversions } from '../../hooks/use-product-unit-conversions';

/**
 * Repeatable unit conversion rows. The form builder has no ARRAY field yet, so this stays a
 * `useFieldArray` block inside the same form (documented gap in docs/FORMS.md).
 */
export const ProductUnitConversionsField = memo(function ProductUnitConversionsField({
  disabled,
}: {
  disabled: boolean;
}) {
  const { control, rows, options, addRow, remove } = useProductUnitConversions();
  const { errors } = useFormState({ control, name: 'unitConversions' });
  const listError = errors.unitConversions?.root?.message ?? errors.unitConversions?.message;
  return (
    <Field>
      <div className="flex items-center justify-between">
        <FieldLabel>Additional Unit Conversions</FieldLabel>
        <Button
          type="button"
          variant="outline"
          onClick={addRow}
          disabled={disabled || !options.length}
        >
          Add Unit
        </Button>
      </div>
      <div className="space-y-3 pt-2">
        {rows.length ? null : (
          <p className="text-sm text-muted-foreground">
            Optional. Example: pack = 12 (base pieces), box = 120.
          </p>
        )}
        {rows.map((row, index) => {
          const rowErrors = errors.unitConversions?.[index];
          return (
            <div key={row.id} className="space-y-1">
              <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                <Controller
                  control={control}
                  name={`unitConversions.${index}.unitOfMeasure`}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                      <SelectTrigger aria-invalid={Boolean(rowErrors?.unitOfMeasure)}>
                        <SelectValue placeholder="Unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <Controller
                  control={control}
                  name={`unitConversions.${index}.factorToBase`}
                  render={({ field }) => (
                    <Input
                      {...field}
                      placeholder="Factor to base"
                      inputMode="numeric"
                      disabled={disabled}
                      aria-invalid={Boolean(rowErrors?.factorToBase)}
                    />
                  )}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => remove(index)}
                  disabled={disabled}
                >
                  Remove
                </Button>
              </div>
              {rowErrors?.unitOfMeasure?.message || rowErrors?.factorToBase?.message ? (
                <FieldError>
                  {rowErrors?.unitOfMeasure?.message ?? rowErrors?.factorToBase?.message}
                </FieldError>
              ) : null}
            </div>
          );
        })}
        {listError ? <FieldError>{listError}</FieldError> : null}
      </div>
    </Field>
  );
});
