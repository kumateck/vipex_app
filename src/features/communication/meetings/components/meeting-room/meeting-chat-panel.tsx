import { useEffect, useRef } from 'react';
import { SendHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { useMeetingChat } from '../../hooks/use-meeting-chat';
import { MEETING_CHAT_MAX_LENGTH } from '../../utils/meeting-chat';

type Props = { chat: ReturnType<typeof useMeetingChat>; onClose: () => void };

/** Messages for everyone in the meeting, guests included. They are not saved. */
export function MeetingChatPanel({ chat, onClose }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    viewport.current?.scrollTo({ top: viewport.current.scrollHeight });
  }, [chat.messages.length]);
  return (
    <aside className="bg-chat-panel border-chat-divider absolute inset-0 z-20 flex min-h-0 flex-col border-l sm:static sm:w-80 sm:shrink-0">
      <div className="border-chat-divider flex items-center justify-between border-b px-3 py-2">
        <h3 className="text-sm font-semibold">Meeting chat</h3>
        <Button variant="ghost" size="icon-sm" aria-label="Close meeting chat" onClick={onClose}>
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
      <div
        ref={viewport}
        aria-live="polite"
        className="bg-chat-canvas min-h-0 flex-1 space-y-2 overflow-y-auto p-3"
      >
        {chat.messages.length ? (
          chat.messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'shadow-bubble max-w-[85%] rounded-lg px-3 py-1.5 text-sm',
                message.own
                  ? 'bg-bubble-own text-bubble-own-foreground ml-auto'
                  : 'bg-bubble-incoming text-bubble-incoming-foreground',
              )}
            >
              {message.own ? null : <p className="text-xs font-semibold">{message.senderName}</p>}
              <p className="break-words whitespace-pre-wrap">{message.text}</p>
            </div>
          ))
        ) : (
          <p className="text-muted-foreground text-center text-xs">
            Messages are only seen by people in the meeting and are not saved.
          </p>
        )}
      </div>
      <form
        className="border-chat-divider flex gap-2 border-t p-2"
        onSubmit={(event) => {
          event.preventDefault();
          void chat.send();
        }}
      >
        <Input
          aria-label="Message everyone"
          placeholder="Message everyone"
          maxLength={MEETING_CHAT_MAX_LENGTH}
          value={chat.input}
          onChange={(event) => chat.setInput(event.target.value)}
        />
        <Button type="submit" size="icon" aria-label="Send message" disabled={!chat.input.trim()}>
          <SendHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </aside>
  );
}
