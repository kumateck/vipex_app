import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CommunicationMessage } from '../../../api/communication.api';
import {
  ChatMessageContext,
  type ChatMessageContextValue,
} from '../hooks/use-chat-message-context';
import { buildTranscriptRows } from '../utils/transcript-rows';
import { ChatMessageItem } from './chat-message-item';

const noop = () => undefined;

function context(overrides: Partial<ChatMessageContextValue> = {}): ChatMessageContextValue {
  return {
    currentUserId: 'me',
    isGroupLike: true,
    sharedPins: true,
    nowTs: Date.now(),
    highlightedMessageId: null,
    selectionActive: false,
    selectedIds: new Set(),
    senderLabel: (message) => (message.senderUserId === 'me' ? 'You' : 'Ama Mensah'),
    readReceipt: () => 'read',
    liveCallStatus: () => 'missed',
    joinableCallId: () => null,
    onJoinCall: noop,
    onOpenImage: noop,
    resolveMentionLabel: (handle) => handle,
    resolveReplySenderLabel: (reply) => reply.sender ?? 'Ama Mensah',
    registerMessageElement: noop,
    onJumpToMessage: noop,
    onReply: noop,
    onReact: noop,
    onTogglePin: noop,
    onToggleStar: noop,
    onForward: noop,
    onReport: noop,
    onCopyText: noop,
    onStartSelection: noop,
    onToggleSelected: noop,
    onEdit: noop,
    onDelete: noop,
    onOpenVideo: noop,
    ...overrides,
  };
}

function render(message: Partial<CommunicationMessage>, value = context()) {
  const full: CommunicationMessage = {
    id: 'm1',
    threadId: 't',
    senderUserId: 'peer',
    messageType: 'text',
    body: null,
    metadataJson: null,
    createdAt: '2026-12-06T10:00:00.000Z',
    ...message,
  };
  const [row] = buildTranscriptRows([full], 'me');
  return renderToStaticMarkup(
    <ChatMessageContext value={value}>
      <ChatMessageItem row={row!} />
    </ChatMessageContext>,
  );
}

describe('ChatMessageItem variants', () => {
  it('renders an incoming group bubble with tail, sender tone and hover actions', () => {
    const html = render({ body: 'Parcel at shelf B' });
    expect(html).toContain('bg-bubble-incoming');
    expect(html).toContain('rounded-tl-none');
    expect(html).toMatch(/text-sender-[1-6]/);
    expect(html).toContain('Ama Mensah');
    expect(html).toContain('aria-label="React to message"');
    expect(html).toContain('aria-label="More message actions"');
  });

  it('shows read ticks, pin and star on own messages', () => {
    const html = render({
      senderUserId: 'me',
      body: 'Done',
      metadataJson: { pinnedByUserIds: ['me'], starredByUserIds: ['me'] },
    });
    expect(html).toContain('bg-bubble-own');
    expect(html).toContain('aria-label="Read"');
    expect(html).toContain('aria-label="Pinned"');
    expect(html).toContain('aria-label="Starred"');
    expect(html).not.toContain('Ama Mensah');
  });

  it('renders deleted, call, reply, link, forwarded and unsupported variants', () => {
    expect(render({ deletedAt: '2026-12-06T10:01:00.000Z' })).toContain('This message was deleted');
    const call = render({ messageType: 'call', metadataJson: { callId: 'c1', callType: 'video' } });
    expect(call).toContain('Video call');
    expect(call).toContain('Missed');
    const reply = render({
      body: 'Yes',
      replyToMessageId: 'm0',
      metadataJson: { replyToBody: 'Is it ready?', replyToSenderName: 'Kofi' },
    });
    expect(reply).toContain('Is it ready?');
    expect(render({ body: 'Track https://vipex.app/track/1' })).toContain('vipex.app');
    expect(render({ body: 'Hi', metadataJson: { forwardedFrom: { messageId: 'x' } } })).toContain(
      'Forwarded',
    );
    expect(render({ messageType: 'poll' })).toContain('supported here');
  });

  it('renders image, audio and document attachments', () => {
    const html = render({
      messageType: 'file',
      metadataJson: {
        attachments: [
          { kind: 'image', url: 'https://f/a.png', name: 'a.png' },
          { kind: 'audio', url: 'https://f/v.webm', name: 'Voice note' },
          { kind: 'file', url: 'https://f/r.pdf', name: 'report.pdf' },
        ],
      },
    });
    expect(html).toContain('alt="a.png"');
    expect(html).toContain('<audio');
    expect(html).toContain('Document · Open');
  });

  it('shows a selection checkbox and hides hover actions while selecting', () => {
    const html = render(
      { body: 'Pick me' },
      context({ selectionActive: true, selectedIds: new Set(['m1']) }),
    );
    expect(html).toContain('role="checkbox"');
    expect(html).toContain('aria-checked="true"');
    expect(html).not.toContain('More message actions');
  });
});
