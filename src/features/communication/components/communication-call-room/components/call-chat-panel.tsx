import type { RefObject } from 'react';
import { SendHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { CommunicationMessage } from '../../../api/communication.api';

type Props = {
  messages: CommunicationMessage[];
  currentUserId: string;
  userLabelById: Map<string, string>;
  viewportRef: RefObject<HTMLDivElement | null>;
  input: string;
  setInput: (value: string) => void;
  sending: boolean;
  onSend: () => void;
};

/** Messages of the call's conversation, readable and writable without leaving the call. */
export function CallChatPanel(props: Props) {
  return (
    <section aria-label="Call chat" className="flex min-h-0 flex-1 flex-col">
      <div
        ref={props.viewportRef}
        aria-live="polite"
        className="bg-chat-canvas min-h-0 flex-1 space-y-2 overflow-y-auto p-3"
      >
        {props.messages.length ? (
          props.messages.map((message) => {
            const own = message.senderUserId === props.currentUserId;
            const label = own
              ? 'You'
              : (props.userLabelById.get(message.senderUserId ?? '') ??
                message.senderName ??
                'Colleague');
            return (
              <div
                key={message.id}
                className={cn(
                  'shadow-bubble max-w-[85%] rounded-lg px-3 py-1.5 text-sm',
                  own
                    ? 'bg-bubble-own text-bubble-own-foreground ml-auto'
                    : 'bg-bubble-incoming text-bubble-incoming-foreground',
                )}
              >
                {own ? null : <p className="text-xs font-semibold">{label}</p>}
                <p className="break-words whitespace-pre-wrap">{message.body ?? '(attachment)'}</p>
              </div>
            );
          })
        ) : (
          <p className="text-muted-foreground text-center text-xs">No messages in this call yet.</p>
        )}
      </div>
      <form
        className="border-chat-divider flex gap-2 border-t p-2"
        onSubmit={(event) => {
          event.preventDefault();
          props.onSend();
        }}
      >
        <Input
          aria-label="Message the call"
          placeholder="Type a message"
          value={props.input}
          onChange={(event) => props.setInput(event.target.value)}
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send message"
          disabled={props.sending || !props.input.trim()}
        >
          <SendHorizontal className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </section>
  );
}
