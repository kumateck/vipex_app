import { Modal, Share, StyleSheet, Text, View } from 'react-native';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import Clipboard from '@react-native-clipboard/clipboard';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { mobileSpacing } from '@mobile/theme/layout';

export type TicketPreview = {
  queueCode: string;
  locationName?: string | null;
  message: string;
  smsStatus: 'sent' | 'failed' | 'existing' | 'not-requested' | 'unknown';
};

const smsText: Record<TicketPreview['smsStatus'], string> = {
  sent: 'SMS sent to the receiver.',
  failed: 'The ticket is ready. SMS failed. Share or copy the code below.',
  existing: 'This ticket was already issued. You can share it again.',
  'not-requested': 'No SMS was requested. Share or copy the code below.',
  unknown: 'The ticket is saved. SMS delivery could not be confirmed.',
};

export function QueueTicketDialog({
  ticket,
  onClose,
}: {
  ticket: TicketPreview;
  onClose: () => void;
}) {
  const { theme } = useAppearance();
  async function shareTicket() {
    try {
      await Share.share({ message: ticket.message });
    } catch {
      notifyError('Share failed', 'Could not share the ticket. You can copy its code.');
    }
  }
  function copyCode() {
    try {
      Clipboard.setString(ticket.queueCode);
      notifySuccess('Queue code copied.');
    } catch {
      notifyError('Copy failed', 'Could not copy the queue code.');
    }
  }
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Card>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.colors.text }]}>
            Queue ticket ready
          </Text>
          <Text selectable style={[styles.code, { color: theme.colors.text }]}>
            {ticket.queueCode}
          </Text>
          {ticket.locationName ? <AppText variant="subhead">{ticket.locationName}</AppText> : null}
          <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.textMuted }}>
            {smsText[ticket.smsStatus]}
          </Text>
          <View style={styles.actions}>
            <Button title="Copy code" variant="secondary" onPress={copyCode} />
            <Button title="Share ticket" onPress={() => void shareTicket()} />
            <Button title="Done" variant="ghost" onPress={onClose} />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: mobileSpacing.lg,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  title: { fontSize: 18, fontWeight: '700' },
  code: { fontSize: 32, fontWeight: '800' },
  actions: { gap: mobileSpacing.sm },
});
