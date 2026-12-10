import { StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  SelectField,
  type SelectOption,
  TextField,
} from '@mobile/components/ui/v2';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

type Props = {
  destination: {
    branchId: string;
    onBranchChange: (value: string) => void;
    branchOptions: SelectOption[];
    isLoadingBranches: boolean;
    locationId: string;
    onLocationChange: (value: string) => void;
    locationOptions: SelectOption[];
    isLoadingLocations: boolean;
    locationsFailed: boolean;
    retryLocations: () => void;
  };
  parcel: {
    content: string;
    setContent: (value: string) => void;
    value: string;
    setValue: (value: string) => void;
  };
  error: string | null;
};

export function SelfServiceParcelFields({ destination, parcel, error }: Props) {
  return (
    <View style={styles.section}>
      <AppText variant="headline" style={styles.title}>
        Destination & parcel
      </AppText>
      <SelectField
        label="Destination branch"
        value={destination.branchId}
        options={destination.branchOptions}
        onChange={destination.onBranchChange}
        loading={destination.isLoadingBranches}
        placeholder="Select destination branch"
      />
      <SelectField
        label="Pickup location"
        value={destination.locationId}
        options={destination.locationOptions}
        onChange={destination.onLocationChange}
        loading={destination.isLoadingLocations}
        disabled={
          !destination.branchId || destination.isLoadingLocations || destination.locationsFailed
        }
        placeholder={destination.branchId ? 'Select location' : 'Select destination branch first'}
      />
      {destination.locationsFailed ? (
        <Button
          title="Retry pickup locations"
          variant="ghost"
          onPress={destination.retryLocations}
        />
      ) : null}
      <TextField
        label="What's inside the parcel"
        value={parcel.content}
        onChangeText={parcel.setContent}
        multiline
        maxLength={255}
      />
      <TextField
        label="Declared value (GHS)"
        value={parcel.value}
        onChangeText={parcel.setValue}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />
      {error ? (
        <AppText variant="footnote" tone="danger" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: mobileSpacing.xs },
  title: { ...mobileTextStyles.headline },
  error: { ...mobileTextStyles.footnote },
});
