import { AppText, SelectField } from '@mobile/components/ui/v2';
import { pickupOfficeLabel, type ReceivingOfficeOption } from '@/shared/shipments/receiving-office';

const AUTOMATIC = 'automatic';

export function ReceivingOfficeField({
  options,
  officeId,
  setOfficeId,
  isLoading,
  isError,
  allowAutomatic,
  disabled,
}: {
  options: readonly ReceivingOfficeOption[];
  officeId: string;
  setOfficeId: (id: string) => void;
  isLoading?: boolean;
  isError?: boolean;
  allowAutomatic?: boolean;
  disabled?: boolean;
}) {
  if (isError)
    return (
      <AppText accessibilityRole="alert" variant="subhead" tone="danger">
        Could not load receiving offices.
      </AppText>
    );
  if (!isLoading && !options.length) return null;

  const items = options.map((option) => ({
    value: option.id,
    label: pickupOfficeLabel(option.locationName, option.name),
  }));
  if (allowAutomatic) items.unshift({ value: AUTOMATIC, label: 'Use the location’s only office' });
  return (
    <SelectField
      label="Receiving office"
      value={officeId || (allowAutomatic ? AUTOMATIC : '')}
      options={items}
      onChange={(value) => setOfficeId(value === AUTOMATIC ? '' : value)}
      placeholder="Select receiving office"
      loading={isLoading}
      disabled={isLoading || disabled}
    />
  );
}
