import { memo, useCallback, useRef } from 'react';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { AppText, EmptyState, SkeletonRows } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ConversationScreenState } from '../hooks/use-conversation-screen';
import type { TimelineRow } from '../types/conversation.types';
import {
  isDeleted,
  isEdited,
  isStarredBy,
  reactionSummary,
  readStatus,
} from '../utils/message-state';
import { replyTargetId } from '../utils/reply';
import { MessageBubble } from './message-bubble';

/** Within this many points of the bottom, new messages keep the view at the bottom. */
const STICK_TO_BOTTOM = 120;

type Props = { state: ConversationScreenState };

/** The scrolling conversation: day chips and bubbles, opening at the newest message. */
export const ConversationTimeline = memo(function ConversationTimeline({ state }: Props) {
  const { theme } = useAppearance();
  const { thread, jump, rows, readStates, nameOf, actions, menu, selection } = state;
  const nearBottom = useRef(true);
  const { currentUserId } = thread;
  const isGroup = thread.showSenderNames;

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    nearBottom.current =
      contentSize.height - (contentOffset.y + layoutMeasurement.height) < STICK_TO_BOTTOM;
  }, []);

  const renderRow = (row: TimelineRow) => {
    if (row.type === 'day') {
      return (
        <View key={row.key} style={styles.dayWrap} accessibilityRole="header">
          <View style={[styles.dayChip, { backgroundColor: theme.colors.card }]}>
            <AppText variant="caption1" tone="muted" weight="600">
              {row.label}
            </AppText>
          </View>
        </View>
      );
    }
    const { message } = row;
    const mine = thread.isMyMessage(message);
    const reply = replyTargetId(message);
    const replySource = reply ? thread.messages.find((item) => item.id === reply) : undefined;
    const selecting = selection.active;
    const selected = Boolean(selection.ids?.has(message.id));
    return (
      <View
        key={row.key}
        onLayout={(event) => jump.recordOffset(message.id, event.nativeEvent.layout.y)}
        accessibilityState={selecting ? { selected } : undefined}
        style={[
          selecting && styles.selectRow,
          selected && { backgroundColor: theme.colors.selected },
        ]}
      >
        {selecting ? (
          <Ionicons
            name={selected ? 'checkmark-circle' : 'ellipse-outline'}
            size={22}
            color={selected ? theme.colors.primary : theme.colors.textSubtle}
            style={isDeleted(message) ? styles.hiddenCheck : undefined}
          />
        ) : null}
        <View style={selecting ? styles.selectBubble : undefined}>
          <MessageBubble
            message={message}
            mine={mine}
            senderName={nameOf(message)}
            showSenderName={isGroup && !mine && row.firstInCluster}
            lastInCluster={row.lastInCluster}
            highlighted={jump.highlightedId === message.id}
            edited={isEdited(message)}
            deleted={isDeleted(message)}
            starred={isStarredBy(message, currentUserId)}
            status={mine ? readStatus(message, readStates, currentUserId) : null}
            reactions={reactionSummary(message, currentUserId)}
            replySender={replySource ? nameOf(replySource) : null}
            replyTargetId={replySource ? reply : null}
            onOpenActions={menu.open}
            onReact={actions.react}
            onJumpTo={jump.jumpTo}
            onSelect={selecting ? selection.toggle : undefined}
          />
        </View>
      </View>
    );
  };

  return (
    <ScrollView
      ref={jump.scrollRef}
      style={{ flex: 1, backgroundColor: theme.chat.canvas }}
      contentContainerStyle={styles.content}
      onScroll={onScroll}
      scrollEventThrottle={100}
      keyboardShouldPersistTaps="handled"
      onContentSizeChange={() => {
        if (nearBottom.current) jump.scrollRef.current?.scrollToEnd({ animated: false });
      }}
    >
      {thread.loading && !rows.length ? (
        <SkeletonRows count={6} />
      ) : rows.length ? (
        rows.map(renderRow)
      ) : (
        <EmptyState
          icon="chatbubbles-outline"
          title="No messages yet"
          message="Say hello to start the conversation."
        />
      )}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  content: { paddingHorizontal: 10, paddingVertical: 8, flexGrow: 1 },
  dayWrap: { alignItems: 'center', marginVertical: 8 },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: -10,
    paddingHorizontal: 10,
  },
  selectBubble: { flex: 1 },
  hiddenCheck: { opacity: 0 },
  dayChip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
});
