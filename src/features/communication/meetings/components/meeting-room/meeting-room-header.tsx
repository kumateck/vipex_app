import { Copy, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  title: string;
  people: number;
  connected: boolean;
  onCopyLink: () => void;
};

/** Meeting title, how many are in, and the link to share. */
export function MeetingRoomHeader({ title, people, connected, onCopyLink }: Props) {
  return (
    <header className="border-chat-divider flex shrink-0 items-center gap-3 border-b px-4 py-3">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold">{title}</h1>
        <p className="text-muted-foreground flex items-center gap-1 text-xs">
          <Users className="size-3.5" aria-hidden="true" />
          {connected ? `${people} in the meeting` : 'Connecting…'}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onCopyLink}>
        <Copy className="size-4" aria-hidden="true" />
        Copy link
      </Button>
    </header>
  );
}
