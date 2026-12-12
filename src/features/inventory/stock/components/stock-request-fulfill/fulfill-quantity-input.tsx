import { Input } from '@/components/ui/input';
import type { CustomFieldRenderProps } from '@/shared/forms';
import { EXCEEDS_AVAILABLE_MESSAGE } from '../../utils/stock-request-fulfill-form';

/** Fulfil quantity with the over-available warning under it (Fulfill stays disabled). */
export function FulfillQuantityInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  disabled,
  exceedsAvailable,
}: CustomFieldRenderProps & { exceedsAvailable: boolean }) {
  return (
    <>
      <Input
        id={id}
        name={name}
        placeholder="e.g. 2"
        aria-invalid={invalid}
        disabled={disabled}
        value={(value as string | undefined) ?? ''}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
      />
      {exceedsAvailable ? (
        <p className="text-sm text-destructive">{EXCEEDS_AVAILABLE_MESSAGE}</p>
      ) : null}
    </>
  );
}
