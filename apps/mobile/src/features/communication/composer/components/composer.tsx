import { memo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { IconButton } from '@mobile/components/ui/v2';
import {
  AttachmentUploadStrip,
  type AttachmentSender,
} from '@mobile/features/communication/attachments';
import { RecordingBar, useVoiceRecorder } from '@mobile/features/communication/voice-notes';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { MobileUserOption } from '@mobile/types/communication';
import { useComposerInput } from '../hooks/use-composer-input';
import { MAX_MESSAGE_LENGTH } from '../utils/insert-text';
import { AttachSheet } from './attach-sheet';
import { EmojiPanel } from './emoji-panel';
import { MentionSuggestions } from './mention-suggestions';
import { ReplyStrip } from './reply-strip';

export type ComposerProps = {
  text: string;
  setText: (value: string) => void;
  selection: { start: number; end: number };
  setSelection: (value: { start: number; end: number }) => void;
  sending: boolean;
  onSend: () => void;
  mentionSuggestions: MobileUserOption[];
  showMentions: boolean;
  insertMention: (user: MobileUserOption | 'everyone') => void;
  reply: { sender: string; body: string } | null;
  onCancelReply: () => void;
  attachments: AttachmentSender;
};

/**
 * The message bar: emoji, text, attach and camera in a pill, and the send button. With an
 * empty field the send button records a voice note instead.
 */
export const Composer = memo(function Composer(props: ComposerProps) {
  const { theme } = useAppearance();
  const [attachOpen, setAttachOpen] = useState(false);
  const input = useComposerInput(props);
  const voice = useVoiceRecorder({ onRecorded: props.attachments.addFiles });
  const hasText = props.text.trim().length > 0;
  const canSend = hasText && !props.sending;
  const showMic = !hasText && !props.sending;
  const onMainPress = voice.recording ? voice.send : showMic ? voice.start : props.onSend;

  return (
    <View style={styles.wrap}>
      <AttachmentUploadStrip
        uploads={props.attachments.uploads}
        onRetry={props.attachments.retry}
        onRemove={props.attachments.remove}
      />
      {props.showMentions ? (
        <MentionSuggestions users={props.mentionSuggestions} onPick={props.insertMention} />
      ) : null}
      {props.reply ? (
        <ReplyStrip
          sender={props.reply.sender}
          body={props.reply.body}
          onCancel={props.onCancelReply}
        />
      ) : null}
      <View style={styles.row}>
        {voice.recording ? (
          <RecordingBar elapsedSec={voice.elapsedSec} onCancel={voice.cancel} />
        ) : (
          <View style={[styles.pill, { backgroundColor: theme.colors.card }]}>
            <IconButton
              icon={input.emojiOpen ? 'keypad-outline' : 'happy-outline'}
              label={input.emojiOpen ? 'Show keyboard' : 'Emoji'}
              onPress={input.toggleEmoji}
            />
            <TextInput
              ref={input.inputRef}
              value={props.text}
              onChangeText={props.setText}
              selection={input.forcedSelection}
              onSelectionChange={(event) => input.onSelectionChange(event.nativeEvent.selection)}
              onFocus={input.onFocus}
              placeholder="Message"
              placeholderTextColor={theme.colors.inputPlaceholder}
              accessibilityLabel="Message"
              maxLength={MAX_MESSAGE_LENGTH}
              multiline
              maxFontSizeMultiplier={1.6}
              style={[styles.input, { color: theme.colors.text }]}
            />
            <IconButton icon="attach" label="Attach" onPress={() => setAttachOpen(true)} />
            {props.text.trim() ? null : (
              <IconButton
                icon="camera-outline"
                label="Take a photo"
                onPress={() => void props.attachments.takePhoto()}
              />
            )}
          </View>
        )}
        <Pressable
          onPress={() => void onMainPress()}
          disabled={!voice.recording && !canSend && !showMic}
          accessibilityRole="button"
          accessibilityLabel={
            voice.recording ? 'Send voice note' : showMic ? 'Record voice note' : 'Send'
          }
          accessibilityState={{ busy: props.sending }}
          style={[styles.send, { backgroundColor: theme.colors.primary }]}
        >
          {props.sending ? (
            <ActivityIndicator color={theme.colors.primaryText} />
          ) : (
            <Ionicons
              name={showMic && !voice.recording ? 'mic' : 'send'}
              size={20}
              color={theme.colors.primaryText}
            />
          )}
        </Pressable>
      </View>
      {input.emojiOpen ? <EmojiPanel onPick={input.insertEmoji} /> : null}
      <AttachSheet
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        attachments={props.attachments}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 24,
    paddingHorizontal: 4,
    minHeight: 48,
  },
  input: {
    flex: 1,
    ...mobileTextStyles.body,
    maxHeight: 120,
    paddingTop: 13,
    paddingBottom: 13,
    paddingHorizontal: 4,
  },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
