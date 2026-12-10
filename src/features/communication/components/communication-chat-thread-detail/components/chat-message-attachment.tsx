import { File, FileText, Mic, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MediaAttachment } from '../types/communication-chat-thread-detail.types';

type ChatMessageAttachmentProps = {
  attachment: MediaAttachment;
  isOwnMessage: boolean;
  onOpenVideo: (url: string, label?: string) => void;
  onOpenImage: (url: string) => void;
};

const DOCUMENT_PATTERN = /\.(pdf|docx?|xlsx?|pptx?|txt|csv)(\?|#|$)/i;

function AttachmentCard({
  icon,
  title,
  subtitle,
  isOwn,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  isOwn: boolean;
}) {
  return (
    <span
      className={cn(
        'flex min-w-0 items-center gap-3 rounded-md p-2',
        isOwn ? 'bg-bubble-own-quote' : 'bg-bubble-quote',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-md',
          isOwn ? 'bg-bubble-own-foreground/15' : 'bg-bubble-accent/15 text-bubble-accent',
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{title}</span>
        <span className="block truncate text-xs opacity-75">{subtitle}</span>
      </span>
    </span>
  );
}

/** Image, video, voice/audio, document and file variants of a message attachment. */
export function ChatMessageAttachment({
  attachment,
  isOwnMessage,
  onOpenVideo,
  onOpenImage,
}: ChatMessageAttachmentProps) {
  const label = attachment.label?.trim();

  if (attachment.kind === 'image') {
    return (
      <button
        type="button"
        onClick={() => onOpenImage(attachment.url)}
        aria-label={`Open image${label ? ` ${label}` : ''}`}
        className="focus-visible:ring-ring block cursor-zoom-in overflow-hidden rounded-md focus-visible:outline-none focus-visible:ring-2"
      >
        <img
          src={attachment.url}
          alt={label || 'Image attachment'}
          className="max-h-80 w-full max-w-[300px] object-cover"
          loading="lazy"
        />
      </button>
    );
  }

  if (attachment.kind === 'video') {
    return (
      <button
        type="button"
        onClick={() => onOpenVideo(attachment.url, attachment.label)}
        aria-label={`Play video${label ? ` ${label}` : ''}`}
        className="focus-visible:ring-ring relative block w-full max-w-[300px] overflow-hidden rounded-md focus-visible:outline-none focus-visible:ring-2"
      >
        {attachment.thumbnailUrl ? (
          <img src={attachment.thumbnailUrl} alt="" className="max-h-80 w-full object-cover" />
        ) : (
          <video
            src={attachment.url}
            className="max-h-80 w-full object-cover"
            preload="metadata"
            muted
          />
        )}
        <span className="bg-foreground/30 pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="bg-background/90 text-foreground inline-flex size-12 items-center justify-center rounded-full shadow">
            <Play className="size-6 fill-current" aria-hidden="true" />
          </span>
        </span>
      </button>
    );
  }

  if (attachment.kind === 'audio') {
    return (
      <span className="block w-[min(300px,100%)] space-y-1.5">
        <AttachmentCard
          icon={<Mic className="size-5" />}
          title={label || 'Voice message'}
          subtitle="Audio"
          isOwn={isOwnMessage}
        />
        <audio
          src={attachment.url}
          controls
          preload="metadata"
          className="h-9 w-full"
          aria-label={label || 'Voice message'}
        />
      </span>
    );
  }

  const isDocument = DOCUMENT_PATTERN.test(label || attachment.url);
  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      className="focus-visible:ring-ring block w-[min(300px,100%)] rounded-md focus-visible:outline-none focus-visible:ring-2"
    >
      <AttachmentCard
        icon={isDocument ? <FileText className="size-5" /> : <File className="size-5" />}
        title={label || (isDocument ? 'Document' : 'File')}
        subtitle={isDocument ? 'Document · Open' : 'File · Open'}
        isOwn={isOwnMessage}
      />
    </a>
  );
}
