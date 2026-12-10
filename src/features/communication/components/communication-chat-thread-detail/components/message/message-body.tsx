import { Ban, CircleHelp, Forward } from 'lucide-react';
import type { CommunicationMessage } from '../../../../api/communication.api';
import { useChatMessageContext } from '../../hooks/use-chat-message-context';
import {
  asRecord,
  extractMediaAttachments,
} from '../../utils/communication-chat-thread-detail-media';
import {
  extractRecordingDurationLabel,
  extractReplyPreview,
  renderCallOrMeetingBubble,
  renderMeetingReminderBubble,
  renderRichText,
} from '../../utils/communication-chat-thread-detail-message';
import { firstLinkIn } from '../../utils/transcript-rows';
import { ChatMessageAttachment } from '../chat-message-attachment';
import { MessageCallCard } from './message-call-card';
import { MessageLinkCard } from './message-link-card';
import { MessageReplyQuote } from './message-reply-quote';

export type BodyLayout = { metaBelow: boolean };

/** Whether the time sits on its own line (media, cards) or beside the last text line. */
export function bodyLayoutFor(message: CommunicationMessage): BodyLayout {
  if (message.deletedAt) return { metaBelow: false };
  if (message.messageType === 'call' || message.messageType === 'meeting') {
    return { metaBelow: true };
  }
  const hasMedia = extractMediaAttachments(message).length > 0;
  return { metaBelow: hasMedia && !message.body?.trim() };
}

function isForwarded(message: CommunicationMessage) {
  return Boolean(asRecord(asRecord(message.metadataJson)?.forwardedFrom));
}

const KNOWN_TYPES = new Set(['text', 'image', 'video', 'audio', 'file', 'call', 'meeting']);

/** Content of a bubble: every Dodo variant mapped onto ViPex message shapes. */
export function MessageBody({ message, isOwn }: { message: CommunicationMessage; isOwn: boolean }) {
  const context = useChatMessageContext();
  if (message.deletedAt) {
    return (
      <span className="inline-flex items-center gap-1.5 italic opacity-75">
        <Ban className="size-3.5" aria-hidden="true" />
        This message was deleted
      </span>
    );
  }
  if (message.messageType === 'call') {
    const joinId = context.joinableCallId(message);
    return (
      <MessageCallCard
        message={message}
        isOwn={isOwn}
        liveStatus={context.liveCallStatus(message)}
        onJoin={joinId ? () => context.onJoinCall(joinId) : undefined}
      />
    );
  }

  const attachments = extractMediaAttachments(message);
  const reply = extractReplyPreview(message);
  const duration = extractRecordingDurationLabel(message);
  const body = message.body?.trim() ? message.body : null;
  const link = body && !attachments.length ? firstLinkIn(body) : null;
  const meeting = renderCallOrMeetingBubble(message, null);
  const unsupported =
    !body && !attachments.length && !meeting && !KNOWN_TYPES.has(message.messageType);

  return (
    <>
      {isForwarded(message) ? (
        <span className="mb-0.5 flex items-center gap-1 text-xs italic opacity-75">
          <Forward className="size-3" aria-hidden="true" />
          Forwarded
        </span>
      ) : null}
      {reply ? <MessageReplyQuote reply={reply} isOwn={isOwn} /> : null}
      {meeting}
      {renderMeetingReminderBubble(message, context.nowTs)}
      {attachments.length ? (
        <span className="mb-1 flex flex-col gap-1.5">
          {attachments.map((attachment, index) => (
            <ChatMessageAttachment
              key={`${attachment.kind}-${attachment.url}-${index}`}
              attachment={attachment}
              isOwnMessage={isOwn}
              onOpenVideo={context.onOpenVideo}
              onOpenImage={(url) => context.onOpenImage(url, message.id)}
            />
          ))}
        </span>
      ) : null}
      {duration ? <span className="block text-xs opacity-75">Recording · {duration}</span> : null}
      {link ? <MessageLinkCard url={link} isOwn={isOwn} /> : null}
      {body ? (
        <span className="whitespace-pre-wrap">
          {renderRichText(body, context.resolveMentionLabel)}
        </span>
      ) : null}
      {unsupported ? (
        <span className="inline-flex items-center gap-1.5 italic opacity-80">
          <CircleHelp className="size-3.5" aria-hidden="true" />
          This message type isn&apos;t supported here
        </span>
      ) : null}
    </>
  );
}
