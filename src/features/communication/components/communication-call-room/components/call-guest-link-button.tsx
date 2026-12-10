import { useState } from 'react';
import { Copy, Link2, Link2Off, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCopyText } from '../../../meetings/hooks/use-copy-text';
import { useCallGuestLink } from '../hooks/use-call-guest-link';

/** Group calls: a link people outside the group can use to join as guests. */
export function CallGuestLinkButton({ callId }: { callId: string }) {
  const [open, setOpen] = useState(false);
  const link = useCallGuestLink(callId, open);
  const copy = useCopyText();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5">
          <Link2 className="size-4" aria-hidden="true" />
          Guest link
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div>
          <p className="text-sm font-medium">Invite people outside the group</p>
          <p className="text-muted-foreground text-xs">
            Anyone with the link joins this call as a guest, without an account. It stops working
            when the call ends or when you stop sharing it.
          </p>
        </div>
        {link.loading ? (
          <p role="status" className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading…
          </p>
        ) : link.url ? (
          <>
            <div className="flex gap-2">
              <Input readOnly value={link.url} aria-label="Guest link" className="text-xs" />
              <Button
                size="icon"
                variant="outline"
                aria-label="Copy guest link"
                onClick={() => copy(link.url ?? '')}
              >
                <Copy className="size-4" />
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-status-danger gap-1.5"
              disabled={link.busy}
              onClick={() => void link.stop()}
            >
              <Link2Off className="size-4" aria-hidden="true" /> Stop sharing
            </Button>
          </>
        ) : (
          <Button size="sm" disabled={link.busy} onClick={() => void link.share()}>
            Create guest link
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
