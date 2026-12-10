import { Modal, ScrollView, Text } from 'react-native';
import { Button, Card, TextField } from '@mobile/components/ui/v2';
import type { useParcelReturn } from '../hooks/use-parcel-return';

export function ParcelReturnDialog({ state }: { state: ReturnType<typeof useParcelReturn> }) {
  return (
    <Modal
      visible={state.editing}
      animationType="slide"
      onRequestClose={() => state.setEditing(false)}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <Card>
          <Text accessibilityRole="header">Return parcel to source</Text>
          <TextField
            label="Return reason"
            accessibilityLabel="Return reason"
            value={state.reason}
            onChangeText={state.setReason}
            multiline
            maxLength={500}
          />
          <TextField
            label="Additional return charge (GHS)"
            accessibilityLabel="Additional return charge"
            value={state.charge}
            onChangeText={state.setCharge}
            keyboardType="decimal-pad"
            placeholder="0.00"
            maxLength={15}
          />
          <Button
            title="Record return"
            loading={state.busy}
            disabled={state.busy || state.reason.trim().length < 5}
            onPress={() => void state.submit()}
          />
          <Button
            title="Cancel"
            variant="ghost"
            disabled={state.busy}
            onPress={() => state.setEditing(false)}
          />
        </Card>
      </ScrollView>
    </Modal>
  );
}
