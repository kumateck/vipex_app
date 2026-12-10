import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Composer } from '@mobile/features/communication/composer';
import { router } from '@mobile/navigation/router-compat';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useConversationScreen } from '../hooks/use-conversation-screen';
import { isPinned, isStarredBy, myReaction, availableActions } from '../utils/message-state';
import { ThreadCallsProvider } from '@mobile/features/communication/calls';
import {
  ImageViewerProvider,
  useConversationGallery,
} from '@mobile/features/communication/image-viewer';
import { useConversationCall } from '../hooks/use-conversation-call';
import { ConversationHeader } from './conversation-header';
import { ConversationTimeline } from './conversation-timeline';
import { EditMessageSheet } from './edit-message-sheet';
import { ForwardSheet } from './forward-sheet';
import { MessageActionsSheet } from './message-actions-sheet';
import { PinnedBar } from './pinned-bar';
import { ReportMessageSheet } from './report-message-sheet';
import { SelectionBar } from './selection-bar';

/** A direct or group conversation (Workplace chat). */
export function ConversationScreen() {
  const { theme } = useAppearance();
  const insets = useSafeAreaInsets();
  const state = useConversationScreen();
  const { thread, menu } = state;
  const userId = thread.currentUserId;
  const call = useConversationCall({
    threadId: thread.threadId,
    title: thread.title,
    isGroup: !thread.isDirectThread,
  });
  const gallery = useConversationGallery({
    messages: thread.messages,
    usersById: thread.usersById,
    isMine: thread.isMyMessage,
  });

  return (
    <ThreadCallsProvider value={call.threadCalls}>
      <ImageViewerProvider images={gallery}>
        <View style={[styles.root, { backgroundColor: theme.chat.canvas }]}>
          <ConversationHeader
            title={thread.title}
            isGroup={thread.showSenderNames}
            participantCount={thread.participantCount}
            typingLabel={state.typingLabel}
            connected={thread.isSocketConnected}
            onBack={() => router.back()}
            call={call}
          />
          {state.pinned ? <PinnedBar message={state.pinned} onPress={state.jump.jumpTo} /> : null}
          <KeyboardAvoidingView
            style={styles.root}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ConversationTimeline state={state} />
            <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
              {state.selection.active ? (
                <SelectionBar
                  count={state.selection.selected.length}
                  onCancel={state.selection.cancel}
                  onStar={state.selectionActions.star}
                  onCopy={state.selectionActions.copy}
                  onForward={state.selectionActions.forward}
                />
              ) : (
                <Composer
                  text={thread.text}
                  setText={thread.setText}
                  selection={thread.selection}
                  setSelection={thread.setSelection}
                  sending={thread.sending}
                  onSend={() => void thread.onSend()}
                  mentionSuggestions={thread.mentionSuggestions}
                  showMentions={thread.showSenderNames && Boolean(thread.activeMention)}
                  insertMention={thread.insertMention}
                  reply={
                    thread.replyToMessage
                      ? {
                          sender: state.replySenderLabel,
                          body: thread.replyToMessage.body?.trim() || 'Attachment',
                        }
                      : null
                  }
                  onCancelReply={() => thread.setReplyToMessage(null)}
                  attachments={state.attachments}
                />
              )}
            </View>
          </KeyboardAvoidingView>

          <MessageActionsSheet
            message={menu.message}
            actions={menu.message ? availableActions(menu.message, userId) : null}
            pinned={menu.message ? isPinned(menu.message) : false}
            starred={menu.message ? isStarredBy(menu.message, userId) : false}
            myReaction={menu.message ? myReaction(menu.message, userId) : null}
            onClose={menu.close}
            onReact={state.onMenuReact}
            onAction={state.onMenuAction}
          />
          <EditMessageSheet
            message={state.editing.message}
            onClose={state.editing.close}
            onSave={state.actions.edit}
          />
          <ForwardSheet forward={state.forward} />
          <ReportMessageSheet
            message={state.reporting.message}
            onClose={state.reporting.close}
            onReport={state.actions.report}
          />
        </View>
      </ImageViewerProvider>
    </ThreadCallsProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  composer: { paddingHorizontal: 10, paddingTop: 6, gap: 8 },
});
