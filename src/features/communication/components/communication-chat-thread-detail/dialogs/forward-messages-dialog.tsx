import { useMemo, useState } from 'react';
import { Check, Hash, User, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { CommunicationThread } from '../../../api/communication.api';

const MAX_TARGETS = 10;

type ForwardMessagesDialogProps = {
  open: boolean;
  messageCount: number;
  threads: CommunicationThread[];
  threadLabel: (thread: CommunicationThread) => string;
  isForwarding: boolean;
  onOpenChange: (open: boolean) => void;
  onForward: (threadIds: string[]) => void;
};

function ThreadIcon({ type }: { type: string }) {
  if (type === 'group') return <Users className="size-4" aria-hidden="true" />;
  if (type === 'channel') return <Hash className="size-4" aria-hidden="true" />;
  return <User className="size-4" aria-hidden="true" />;
}

/** Choose up to ten of your conversations to forward the selected messages into. */
export function ForwardMessagesDialog({
  open,
  messageCount,
  threads,
  threadLabel,
  isForwarding,
  onOpenChange,
  onForward,
}: ForwardMessagesDialogProps) {
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return threads.filter((thread) => !term || threadLabel(thread).toLowerCase().includes(term));
  }, [search, threadLabel, threads]);

  const toggle = (threadId: string) =>
    setChosen((current) =>
      current.includes(threadId)
        ? current.filter((id) => id !== threadId)
        : current.length < MAX_TARGETS
          ? [...current, threadId]
          : current,
    );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setChosen([]);
          setSearch('');
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Forward {messageCount === 1 ? 'message' : `${messageCount} messages`}
          </DialogTitle>
          <DialogDescription>
            Choose up to {MAX_TARGETS} of your conversations. Reactions, pins and mentions are not
            copied.
          </DialogDescription>
        </DialogHeader>
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
        />
        <ul className="max-h-72 space-y-0.5 overflow-y-auto" aria-label="Conversations">
          {visible.map((thread) => {
            const selected = chosen.includes(thread.id);
            const label = threadLabel(thread);
            return (
              <li key={thread.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={selected}
                  onClick={() => toggle(thread.id)}
                  className={cn(
                    'hover:bg-muted focus-visible:ring-ring flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2',
                    selected && 'bg-message-highlight',
                  )}
                >
                  <span className="bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-full">
                    <ThreadIcon type={thread.threadType} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-5 items-center justify-center rounded border',
                      selected
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-input',
                    )}
                  >
                    {selected ? <Check className="size-3.5" /> : null}
                  </span>
                </button>
              </li>
            );
          })}
          {!visible.length ? (
            <li className="text-muted-foreground p-2 text-sm">No conversations match.</li>
          ) : null}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!chosen.length || isForwarding} onClick={() => onForward(chosen)}>
            {isForwarding ? 'Forwarding…' : `Forward${chosen.length ? ` (${chosen.length})` : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
