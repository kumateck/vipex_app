import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, TextField } from '@mobile/components/ui/v2';
import type { ConversationMessage } from '../types/conversation.types';

const MAX_LENGTH = 4000;

/** Edits the text of your own message (allowed for 5 minutes after sending). */
export const EditMessageSheet = memo(function EditMessageSheet({
  message,
  onClose,
  onSave,
}: {
  message: ConversationMessage | null;
  onClose: () => void;
  onSave: (message: ConversationMessage, body: string) => Promise<boolean>;
}) {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (message) setText(message.body ?? '');
  }, [message]);
  const unchanged = text.trim() === (message?.body ?? '').trim();

  const save = async () => {
    if (!message || !text.trim() || unchanged) return;
    setSaving(true);
    const ok = await onSave(message, text);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <BottomSheet visible={Boolean(message)} onClose={onClose} title="Edit message">
      <View style={styles.body}>
        <TextField
          value={text}
          onChangeText={setText}
          multiline
          autoFocus
          maxLength={MAX_LENGTH}
          accessibilityLabel="Message text"
          hint="You can edit a message for 5 minutes after sending it."
        />
        <View style={styles.actions}>
          <Button title="Cancel" variant="secondary" onPress={onClose} />
          <Button
            title="Save"
            onPress={() => void save()}
            loading={saving}
            disabled={!text.trim() || unchanged}
          />
        </View>
      </View>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, gap: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
});
