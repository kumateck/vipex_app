import { CircleAlert, Clock3, Paperclip, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CommunicationMessage } from '../../../api/communication.api';
import type { OutboxEntry, useChatOutbox } from '../hooks/use-chat-outbox';

function entryLabel(entry: OutboxEntry) {
  const body = entry.request.body?.trim();
  if (body) return { text: body, attachment: false };
  const name = entry.request.metadataJson?.name;
  return { text: typeof name === 'string' && name ? name : 'Attachment', attachment: true };
}

/** Own messages still on their way: shown as pending bubbles with Sending… or Retry. */
export function ChatOutbox({
  outbox,
  messages,
}: {
  outbox: ReturnType<typeof useChatOutbox>;
  messages: readonly CommunicationMessage[];
}) {
  const threadId = messages[0]?.threadId;
  const committed = new Set(messages.map((message) => message.id));
  const visible = outbox.entries.filter(
    (entry) =>
      !committed.has(entry.id) &&
      entry.state !== 'sent' &&
      (!threadId || entry.request.threadId === threadId),
  );
  if (!visible.length) return null;
  return (
    <div
      className="bg-chat-canvas max-h-40 shrink-0 space-y-1 overflow-y-auto px-3 pb-2 sm:px-6"
      aria-live="polite"
    >
      {visible.map((entry) => {
        const label = entryLabel(entry);
        const failed = entry.state === 'failed';
        return (
          <div
            key={entry.id}
            className="bg-bubble-own text-bubble-own-foreground shadow-bubble ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md px-3 py-2"
          >
            <p className="flex items-center gap-1.5 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
              {label.attachment ? <Paperclip className="size-3.5 shrink-0" aria-hidden /> : null}
              {label.text}
            </p>
            <div className="mt-1 flex items-center justify-end gap-1.5 text-xs opacity-85">
              {failed ? (
                <>
                  <CircleAlert className="size-3.5" aria-hidden />
                  <span>Not sent</span>
                  <Button
                    variant="secondary"
                    size="xs"
                    className="ml-1 h-6 gap-1 rounded-full"
                    onClick={() => outbox.retry(entry)}
                    aria-label={`Retry sending ${label.text}`}
                  >
                    <RotateCcw className="size-3" aria-hidden />
                    Retry
                  </Button>
                </>
              ) : (
                <>
                  <Clock3 className="size-3.5" aria-hidden />
                  <span>Sending…</span>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
