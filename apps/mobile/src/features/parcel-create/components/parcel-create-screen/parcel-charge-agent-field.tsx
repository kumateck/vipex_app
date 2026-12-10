import { Button, SelectField } from '@mobile/components/ui/v2';

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
};

export function ParcelChargeAgentField({
  value,
  onChange,
  options,
  loading,
  failed,
  onRetry,
}: Props) {
  return (
    <>
      <SelectField
        label="Agent who charged the parcel (required)"
        value={value}
        onChange={onChange}
        options={options}
        loading={loading}
        disabled={loading || failed || !options.length}
        placeholder={
          failed
            ? 'Unable to load agents'
            : options.length
              ? 'Select agent'
              : 'No active agents available'
        }
        searchPlaceholder="Search agents..."
      />
      {failed ? <Button title="Retry loading agents" variant="ghost" onPress={onRetry} /> : null}
    </>
  );
}
