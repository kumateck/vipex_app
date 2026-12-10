import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  BottomSheet,
  Button,
  SegmentedControl,
  TextField,
  type Segment,
} from '@mobile/components/ui/v2';
import type { ConversationMessage, ReportReason } from '../types/conversation.types';

const REASONS: Segment<ReportReason>[] = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'inappropriate', label: 'Inappropriate' },
  { value: 'other', label: 'Other' },
];

/** Reports someone else's message to moderators; a note is required for "Other". */
export const ReportMessageSheet = memo(function ReportMessageSheet({
  message,
  onClose,
  onReport,
}: {
  message: ConversationMessage | null;
  onClose: () => void;
  onReport: (message: ConversationMessage, reason: ReportReason, note: string) => Promise<boolean>;
}) {
  const [reason, setReason] = useState<ReportReason>('spam');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!message) return;
    setReason('spam');
    setNote('');
  }, [message]);
  const needsNote = reason === 'other' && !note.trim();

  const submit = async () => {
    if (!message || needsNote) return;
    setSending(true);
    const ok = await onReport(message, reason, note);
    setSending(false);
    if (ok) onClose();
  };

  return (
    <BottomSheet visible={Boolean(message)} onClose={onClose} title="Report message">
      <View style={styles.body}>
        <AppText variant="footnote" tone="subtle">
          Moderators review reports. The sender is not told who reported it.
        </AppText>
        <SegmentedControl segments={REASONS} value={reason} onChange={setReason} label="Reason" />
        <TextField
          label={reason === 'other' ? 'What is wrong? (required)' : 'Note (optional)'}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
        />
        <View style={styles.actions}>
          <Button title="Cancel" variant="secondary" onPress={onClose} />
          <Button
            title="Report"
            variant="destructive"
            onPress={() => void submit()}
            loading={sending}
            disabled={needsNote}
          />
        </View>
      </View>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, gap: 14 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
});
