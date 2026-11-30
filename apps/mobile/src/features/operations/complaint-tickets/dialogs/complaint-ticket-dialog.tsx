import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, AppCard, AppInput, AppLabel } from '@mobile/components/ui/mobile';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { useComplaintTicket } from '../hooks/use-complaint-ticket';

export function ComplaintTicketDialog({ state }: { state: ReturnType<typeof useComplaintTicket> }) {
  const { theme } = useAppearance();
  const close = () => {
    if (!state.busy) state.setOpen(false);
  };
  const canAttach = !state.busy && state.attachments.length < 5;
  return (
    <Modal visible={state.open} animationType="slide" onRequestClose={close}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AppCard>
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.colors.text }]}>
            Create complaint ticket
          </Text>
          <AppLabel>Subject</AppLabel>
          <AppInput
            accessibilityLabel="Subject"
            value={state.subject}
            onChangeText={state.setSubject}
            maxLength={255}
            editable={!state.busy}
          />
          <AppLabel>Description</AppLabel>
          <AppInput
            accessibilityLabel="Description"
            value={state.description}
            onChangeText={state.setDescription}
            multiline
            editable={!state.busy}
          />
          <AppLabel>Booking code</AppLabel>
          <AppInput
            accessibilityLabel="Booking code"
            value={state.bookingCode}
            onChangeText={state.setBookingCode}
            maxLength={50}
            editable={!state.busy}
          />
          <View style={styles.buttons}>
            <AppButton
              title="Add photo"
              variant="secondary"
              disabled={!canAttach}
              onPress={() => void state.add('image')}
            />
            <AppButton
              title="Add voice file"
              variant="secondary"
              disabled={!canAttach}
              onPress={() => void state.add('audio')}
            />
          </View>
          {state.attachments.map((file, index) => (
            <View key={`${file.fileName}:${index}`} style={styles.buttons}>
              <Text style={{ color: theme.colors.text }}>{file.fileName}</Text>
              <AppButton
                title={`Remove ${file.fileName}`}
                variant="plain"
                disabled={state.busy}
                onPress={() => state.remove(index)}
              />
            </View>
          ))}
          {state.error ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
              {state.error}
            </Text>
          ) : null}
          <AppButton
            title="Submit ticket"
            disabled={!state.canSubmit || state.busy}
            loading={state.busy}
            onPress={() => void state.submit()}
          />
          <AppButton title="Close" variant="plain" disabled={state.busy} onPress={close} />
        </AppCard>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, flexGrow: 1, justifyContent: 'center' },
  heading: { fontWeight: '800', fontSize: 21 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
});
