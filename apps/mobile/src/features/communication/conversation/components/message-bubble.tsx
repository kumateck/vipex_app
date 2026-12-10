import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { toneIndexOf } from '@mobile/components/ui/v2';
import { CallCard } from '@mobile/features/communication/calls';
import { MeetingCard } from '@mobile/features/communication/meetings';
import {
  ThreadMessageContent,
  extractThreadReplyPreview,
} from '@mobile/features/communication/components/thread/thread-message-content';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { ConversationMessage, ReactionSummary } from '../types/conversation.types';
import { isForwarded } from '../utils/forward';
import { MessageMeta } from './message-meta';
import { MessageReactions } from './message-reactions';
import { ReplyQuote } from './reply-quote';

export type BubbleProps = {
  message: ConversationMessage;
  mine: boolean;
  senderName: string;
  showSenderName: boolean;
  lastInCluster: boolean;
  highlighted: boolean;
  edited: boolean;
  deleted: boolean;
  starred: boolean;
  status: 'sending' | 'failed' | 'sent' | 'read' | null;
  reactions: ReactionSummary[];
  replySender: string | null;
  replyTargetId: string | null;
  onOpenActions: (message: ConversationMessage) => void;
  onReact: (message: ConversationMessage, emoji: string) => void;
  onJumpTo: (messageId: string) => void;
  /** Set while selecting messages: a tap (or long press) adds or removes this one. */
  onSelect?: (message: ConversationMessage) => void;
};

/** One message: sender (groups), reply quote, content, edited/time/ticks and reactions. */
export const MessageBubble = memo(function MessageBubble(props: BubbleProps) {
  const { message, mine, deleted, lastInCluster } = props;
  const { theme } = useAppearance();
  const chat = theme.chat;
  const textColor = mine ? chat.bubbleOwnText : chat.bubbleIncomingText;
  const metaColor = mine ? chat.bubbleOwnText : chat.bubbleMeta;
  const senderColor =
    chat.senders[toneIndexOf(message.senderUserId ?? props.senderName, chat.senders.length)];
  const reply = deleted ? null : extractThreadReplyPreview(message);
  const tail = lastInCluster ? (mine ? styles.tailMine : styles.tailTheirs) : null;
  const select = props.onSelect;

  return (
    <View
      style={[styles.wrap, mine ? styles.mine : styles.theirs, lastInCluster && styles.gapAfter]}
    >
      <Pressable
        onPress={select ? () => select(message) : undefined}
        onLongPress={() => (select ? select(message) : props.onOpenActions(message))}
        delayLongPress={250}
        disabled={deleted}
        accessibilityHint={deleted || select ? undefined : 'Long press for reply, react and more'}
        accessibilityActions={
          deleted || select ? undefined : [{ name: 'longpress', label: 'Message actions' }]
        }
        onAccessibilityAction={() => props.onOpenActions(message)}
        style={[
          styles.bubble,
          tail,
          {
            backgroundColor: mine ? chat.bubbleOwn : chat.bubbleIncoming,
            borderColor: props.highlighted ? theme.colors.primary : 'transparent',
          },
        ]}
      >
        {props.showSenderName ? (
          <Text style={[styles.sender, { color: senderColor }]} numberOfLines={1}>
            {props.senderName}
          </Text>
        ) : null}
        {reply ? (
          <ReplyQuote
            sender={props.replySender ?? reply.sender ?? 'Original message'}
            body={reply.body}
            accent={mine ? chat.bubbleOwnText : theme.colors.primary}
            textColor={metaColor}
            background={mine ? chat.ownQuote : chat.quote}
            onPress={props.replyTargetId ? () => props.onJumpTo(props.replyTargetId!) : null}
          />
        ) : null}
        {!deleted && isForwarded(message) ? (
          <View style={styles.forwarded}>
            <Ionicons name="arrow-redo" size={12} color={metaColor} />
            <Text style={[styles.forwardedText, { color: metaColor }]}>Forwarded</Text>
          </View>
        ) : null}
        {deleted ? (
          <View style={styles.deleted}>
            <Ionicons name="ban-outline" size={14} color={metaColor} />
            <Text style={[styles.deletedText, { color: metaColor }]}>This message was deleted</Text>
          </View>
        ) : message.messageType === 'call' ? (
          <CallCard message={message} mine={mine} textColor={textColor} />
        ) : message.messageType === 'meeting' ? (
          <MeetingCard message={message} mine={mine} textColor={textColor} />
        ) : (
          <ThreadMessageContent message={message} scale={1} textColor={textColor} />
        )}
        <MessageMeta
          createdAt={message.createdAt}
          edited={props.edited}
          starred={props.starred}
          status={props.status}
          color={metaColor}
        />
      </Pressable>
      <MessageReactions
        reactions={props.reactions}
        alignEnd={mine}
        onToggle={(emoji) => props.onReact(message, emoji)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { maxWidth: '84%', marginBottom: 2 },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  gapAfter: { marginBottom: 8 },
  bubble: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 5,
  },
  tailMine: { borderBottomRightRadius: 4 },
  tailTheirs: { borderBottomLeftRadius: 4 },
  sender: { ...mobileTextStyles.caption1, fontWeight: '700', marginBottom: 2 },
  forwarded: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  forwardedText: { ...mobileTextStyles.caption1, fontStyle: 'italic' },
  deleted: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deletedText: { ...mobileTextStyles.callout, fontStyle: 'italic' },
});
