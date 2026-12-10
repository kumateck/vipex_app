import { Text } from 'react-native';
import { Button, SelectField } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { LocationOption } from '@mobile/types/booking';

type Props = {
  value: string;
  options: LocationOption[];
  loading: boolean;
  failed: boolean;
  error: string | null;
  onChange: (value: string) => void;
  onRetry: () => void;
};
export function SelfServicePickupLocationField(props: Props) {
  const { theme } = useAppearance();
  return (
    <>
      <SelectField
        label="Pickup location"
        value={props.value}
        options={props.options.map((location) => ({ value: location.id, label: location.name }))}
        onChange={props.onChange}
        placeholder={props.failed ? 'Could not load locations' : 'Select location'}
        loading={props.loading}
        disabled={props.loading || props.failed || props.options.length === 0}
      />
      {props.error ? (
        <Text style={[mobileTextStyles.subhead, { color: theme.colors.danger }]}>
          {props.error}
        </Text>
      ) : null}
      {props.failed ? (
        <Button title="Retry pickup locations" variant="ghost" onPress={props.onRetry} />
      ) : null}
    </>
  );
}
