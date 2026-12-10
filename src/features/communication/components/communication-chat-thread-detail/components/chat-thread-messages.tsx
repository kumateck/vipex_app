import type { RefObject, UIEvent } from 'react';
import type { TranscriptRow } from '../utils/transcript-rows';
import { ChatMessageItem } from './chat-message-item';
import { ChatTypingIndicator } from './chat-typing-indicator';

type ChatThreadMessagesProps = {
  messagesViewportRef: RefObject<HTMLDivElement | null>;
  onMessagesScroll: (event: UIEvent<HTMLDivElement>) => void;
  isLoadingOlder: boolean;
  isLoadingMessages: boolean;
  hasMoreOlder: boolean;
  isFiltered: boolean;
  rows: TranscriptRow[];
  typingUserLabels: string[];
};

function CanvasChip({ children, live }: { children: string; live?: boolean }) {
  return (
    <div className="flex justify-center py-2" role={live ? 'status' : undefined}>
      <span className="bg-chat-day text-chat-day-foreground shadow-bubble rounded-md px-3 py-1 text-xs">
        {children}
      </span>
    </div>
  );
}

/** Chat canvas: loaded-history markers, clustered rows and the typing indicator. */
export function ChatThreadMessages({
  messagesViewportRef,
  onMessagesScroll,
  isLoadingOlder,
  isLoadingMessages,
  hasMoreOlder,
  isFiltered,
  rows,
  typingUserLabels,
}: ChatThreadMessagesProps) {
  return (
    <div
      ref={messagesViewportRef}
      onScroll={onMessagesScroll}
      role="log"
      aria-label="Conversation messages"
      aria-busy={isLoadingMessages || isLoadingOlder}
      className="bg-chat-canvas min-h-0 flex-1 overflow-y-auto overscroll-contain py-3"
    >
      {isLoadingOlder ? <CanvasChip live>Loading older messages…</CanvasChip> : null}
      {!isLoadingMessages && !isLoadingOlder && !hasMoreOlder && rows.length && !isFiltered ? (
        <CanvasChip>Beginning of loaded conversation</CanvasChip>
      ) : null}
      {isLoadingMessages ? <CanvasChip live>Loading messages…</CanvasChip> : null}

      {rows.map((row) => (
        <ChatMessageItem key={row.message.id} row={row} />
      ))}

      {!isLoadingMessages && !rows.length ? (
        <CanvasChip>
          {isFiltered ? 'No loaded messages match your search.' : 'No messages yet. Say hello.'}
        </CanvasChip>
      ) : null}

      <ChatTypingIndicator labels={typingUserLabels} />
    </div>
  );
}
