import { memo, useRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { AppText, BottomSheet, IconButton, TextField } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { useMeetingChat } from '../hooks/use-meeting-chat';
import { MEETING_CHAT_MAX_LENGTH, type MeetingChatMessage } from '../utils/meeting-chat';

type Props = {
  visible: boolean;
  onClose: () => void;
  chat: ReturnType<typeof useMeetingChat>;
};

const time = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/** Chat with everyone in the room, guests included. It is not saved. */
export const MeetingChatSheet = memo(function MeetingChatSheet({ visible, onClose, chat }: Props) {
  const { theme } = useAppearance();
  const list = useRef<FlatList<MeetingChatMessage>>(null);
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Meeting chat">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AppText variant="footnote" tone="subtle" style={styles.note}>
          Everyone in the meeting sees these messages. They are not saved.
        </AppText>
        <FlatList
          ref={list}
          style={styles.list}
          data={chat.messages}
          keyExtractor={(message) => message.id}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <AppText variant="subhead" tone="subtle" style={styles.empty}>
              No messages yet.
            </AppText>
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.message,
                item.own ? styles.own : null,
                { backgroundColor: item.own ? theme.colors.primary : theme.colors.cardMuted },
              ]}
            >
              <AppText
                variant="caption1"
                weight="600"
                style={{ color: item.own ? theme.colors.primaryText : theme.colors.textSubtle }}
              >
                {item.senderName} · {time(item.sentAt)}
              </AppText>
              <AppText
                variant="body"
                style={{ color: item.own ? theme.colors.primaryText : theme.colors.text }}
              >
                {item.text}
              </AppText>
            </View>
          )}
        />
        <View style={styles.composer}>
          <View style={styles.field}>
            <TextField
              value={chat.input}
              onChangeText={chat.setInput}
              placeholder="Message everyone"
              maxLength={MEETING_CHAT_MAX_LENGTH}
              multiline
              accessibilityLabel="Message everyone"
            />
          </View>
          <IconButton
            icon="send"
            label="Send"
            onPress={() => void chat.send()}
            disabled={!chat.input.trim() || chat.sending}
          />
        </View>
      </KeyboardAvoidingView>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  note: { paddingHorizontal: 20, paddingBottom: 8 },
  list: { maxHeight: 360, paddingHorizontal: 16 },
  empty: { textAlign: 'center', paddingVertical: 24 },
  message: {
    alignSelf: 'flex-start',
    maxWidth: '85%',
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  own: { alignSelf: 'flex-end' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12 },
  field: { flex: 1 },
});
