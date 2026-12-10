import { useCallback } from 'react';
import { Alert } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import {
  deleteMessage,
  editMessage,
  reportMessage,
  toggleFlag,
  toggleReaction,
} from '../services/message-actions';
import type { ConversationMessage, ReportReason } from '../types/conversation.types';
import { isPinned, isStarredBy, myReaction } from '../utils/message-state';

type Params = {
  currentUserId: string | null;
  withAuth: <T>(run: (accessToken: string) => Promise<T>) => Promise<T>;
  /** Reloads the conversation after a change. */
  refresh: () => void | Promise<void>;
};

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Try again.';
}

/** The long-press menu's actions; each one reports its own failure and reloads on success. */
export function useMessageActions({ currentUserId, withAuth, refresh }: Params) {
  const run = useCallback(
    async (failTitle: string, action: (token: string) => Promise<unknown>) => {
      try {
        await withAuth(action);
        await refresh();
        return true;
      } catch (error) {
        notifyError(failTitle, errorText(error));
        return false;
      }
    },
    [refresh, withAuth],
  );

  const react = useCallback(
    (message: ConversationMessage, emoji: string) => {
      const removing = myReaction(message, currentUserId) === emoji;
      return run('Couldn’t react', (token) => toggleReaction(token, message.id, emoji, !removing));
    },
    [currentUserId, run],
  );

  const togglePin = useCallback(
    (message: ConversationMessage) =>
      run('Couldn’t pin', (token) =>
        toggleFlag(token, message.id, 'pinnedByUserIds', !isPinned(message)),
      ),
    [run],
  );

  const toggleStar = useCallback(
    (message: ConversationMessage) =>
      run('Couldn’t star', (token) =>
        toggleFlag(token, message.id, 'starredByUserIds', !isStarredBy(message, currentUserId)),
      ),
    [currentUserId, run],
  );

  const edit = useCallback(
    (message: ConversationMessage, body: string) =>
      run('Couldn’t edit', (token) => editMessage(token, message.id, body.trim())),
    [run],
  );

  const remove = useCallback(
    (message: ConversationMessage) =>
      new Promise<boolean>((resolve) => {
        Alert.alert('Delete message?', 'It will show as deleted for everyone in this chat.', [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () =>
              void run('Couldn’t delete', (token) => deleteMessage(token, message.id)).then(
                resolve,
              ),
          },
        ]);
      }),
    [run],
  );

  const report = useCallback(
    async (message: ConversationMessage, reason: ReportReason, note: string) => {
      const ok = await run('Couldn’t report', (token) =>
        reportMessage(token, { messageId: message.id, reason, note: note.trim() || null }),
      );
      if (ok) notifySuccess('Moderators will review it. The sender is not told.', 'Reported');
      return ok;
    },
    [run],
  );

  const copy = useCallback((message: ConversationMessage) => {
    Clipboard.setString(message.body ?? '');
    notifySuccess('Message copied.', 'Copied');
  }, []);

  const copyText = useCallback((text: string) => {
    if (!text) {
      notifyError('Nothing to copy', 'The selected messages have no text.');
      return;
    }
    Clipboard.setString(text);
    notifySuccess('Messages copied.', 'Copied');
  }, []);

  /** Stars every selected message that you have not starred yet. */
  const starAll = useCallback(
    (messages: readonly ConversationMessage[]) => {
      const pending = messages.filter((message) => !isStarredBy(message, currentUserId));
      if (!pending.length) return Promise.resolve(true);
      return run('Couldn’t star', async (token) => {
        for (const message of pending) {
          await toggleFlag(token, message.id, 'starredByUserIds', true);
        }
      });
    },
    [currentUserId, run],
  );

  return { react, togglePin, toggleStar, edit, remove, report, copy, copyText, starAll };
}

export type MessageActions = ReturnType<typeof useMessageActions>;
