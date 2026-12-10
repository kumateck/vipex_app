import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useComposerAttachments } from '../hooks/use-composer-attachments';
import { useComposerTransfer } from '../hooks/use-composer-transfer';
import { ComposerDropOverlay } from './composer-drop-overlay';

type Props = { threadId: string; disabled?: boolean; className?: string; children: ReactNode };

/**
 * Lets a whole pane (for example the transcript) take dropped files for the thread's
 * composer tray. Pointer only: keyboard users keep the composer's Attach button.
 */
export function ChatFileDropZone({ threadId, disabled = false, className, children }: Props) {
  const { addFiles } = useComposerAttachments(threadId);
  const { dragging, announcement, handlers } = useComposerTransfer({ disabled, onFiles: addFiles });
  const { onPaste: _paste, ...drops } = handlers;
  return (
    <div className={cn('relative', className)} data-dragging={dragging} {...drops}>
      {children}
      {dragging ? <ComposerDropOverlay /> : null}
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
