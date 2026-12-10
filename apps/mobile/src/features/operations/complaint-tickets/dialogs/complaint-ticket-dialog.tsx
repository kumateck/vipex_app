import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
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
        <Card>
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.colors.text }]}>
            Create complaint ticket
          </Text>
          <TextField
            label="Subject"
            accessibilityLabel="Subject"
            value={state.subject}
            onChangeText={state.setSubject}
            maxLength={255}
            editable={!state.busy}
          />
          <TextField
            label="Description"
            accessibilityLabel="Description"
            value={state.description}
            onChangeText={state.setDescription}
            multiline
            editable={!state.busy}
          />
          <TextField
            label="Booking code"
            accessibilityLabel="Booking code"
            value={state.bookingCode}
            onChangeText={state.setBookingCode}
            maxLength={50}
            editable={!state.busy}
          />
          <View style={styles.buttons}>
            <Button
              title="Add photo"
              variant="secondary"
              disabled={!canAttach}
              onPress={() => void state.add('image')}
            />
            <Button
              title="Add voice file"
              variant="secondary"
              disabled={!canAttach}
              onPress={() => void state.add('audio')}
            />
          </View>
          {state.attachments.map((file, index) => (
            <View key={`${file.fileName}:${index}`} style={styles.buttons}>
              <AppText variant="subhead">{file.fileName}</AppText>
              <Button
                title={`Remove ${file.fileName}`}
                variant="ghost"
                disabled={state.busy}
                onPress={() => state.remove(index)}
              />
            </View>
          ))}
          {state.error ? (
            <AppText accessibilityRole="alert" variant="subhead" tone="danger">
              {state.error}
            </AppText>
          ) : null}
          <Button
            title="Submit ticket"
            disabled={!state.canSubmit || state.busy}
            loading={state.busy}
            onPress={() => void state.submit()}
          />
          <Button title="Close" variant="ghost" disabled={state.busy} onPress={close} />
        </Card>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, flexGrow: 1, justifyContent: 'center' },
  heading: { fontWeight: '800', fontSize: 21 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
});
