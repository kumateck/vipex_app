import { View } from 'react-native';
import { AppText, Button, TextField } from '@mobile/components/ui/v2';
import type { useAddRiderSecondReceiver } from '../../hooks';

export function AddRiderSecondReceiverFields({
  form,
}: {
  form: ReturnType<typeof useAddRiderSecondReceiver>;
}) {
  return (
    <View style={{ gap: 10 }}>
      <TextField
        label="Second receiver’s full name"
        value={form.name}
        onChangeText={form.setName}
        autoCapitalize="words"
        maxLength={255}
        editable={!form.saving}
      />
      <TextField
        label="Primary mobile number"
        value={form.phone}
        onChangeText={form.setPhone}
        keyboardType="number-pad"
        placeholder="10 digits"
        editable={!form.saving}
      />
      {form.error ? (
        <AppText accessibilityRole="alert" variant="subhead" tone="danger">
          {form.error}
        </AppText>
      ) : null}
      <Button
        title="Save second receiver"
        loading={form.saving}
        disabled={!form.canSave}
        onPress={() => void form.save()}
      />
      <Button
        title="Back to handover"
        variant="secondary"
        disabled={form.saving}
        onPress={form.close}
      />
    </View>
  );
}
