import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Link preview for the first web address in a text message (no remote fetch). */
export function MessageLinkCard({ url, isOwn }: { url: URL; isOwn: boolean }) {
  const path = `${url.pathname}${url.search}`.replace(/^\/$/, '');
  return (
    <a
      href={url.href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        'mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs',
        'focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2',
        isOwn ? 'bg-bubble-own-quote' : 'bg-bubble-quote',
      )}
    >
      <ExternalLink className="size-4 shrink-0 opacity-80" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block truncate font-semibold">{url.hostname}</span>
        {path ? <span className="block truncate opacity-75">{path}</span> : null}
      </span>
    </a>
  );
}
