import { Modal, ScrollView, Text } from 'react-native';
import { AppButton, AppCard, AppInput, AppLabel } from '@mobile/components/ui/mobile';
import type { useParcelReturn } from '../hooks/use-parcel-return';

export function ParcelReturnDialog({ state }: { state: ReturnType<typeof useParcelReturn> }) {
  return (
    <Modal
      visible={state.editing}
      animationType="slide"
      onRequestClose={() => state.setEditing(false)}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <AppCard>
          <Text accessibilityRole="header">Return parcel to source</Text>
          <AppLabel>Return reason</AppLabel>
          <AppInput
            accessibilityLabel="Return reason"
            value={state.reason}
            onChangeText={state.setReason}
            multiline
            maxLength={500}
          />
          <AppLabel>Additional return charge (GHS)</AppLabel>
          <AppInput
            accessibilityLabel="Additional return charge"
            value={state.charge}
            onChangeText={state.setCharge}
            keyboardType="decimal-pad"
            placeholder="0.00"
            maxLength={15}
          />
          <AppButton
            title="Record return"
            loading={state.busy}
            disabled={state.busy || state.reason.trim().length < 5}
            onPress={() => void state.submit()}
          />
          <AppButton
            title="Cancel"
            variant="plain"
            disabled={state.busy}
            onPress={() => state.setEditing(false)}
          />
        </AppCard>
      </ScrollView>
    </Modal>
  );
}
