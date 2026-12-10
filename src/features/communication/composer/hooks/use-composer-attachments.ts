import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { createId } from '@paralleldrive/cuid2';
import { toast } from 'sonner';
import { attachmentStore } from '../services/attachment-store';
import {
  MAX_TRAY_ATTACHMENTS,
  hasSendableAttachments,
  threadAttachments,
} from '../utils/attachment-queue';
import { attachmentKindOf, partitionAttachments } from '../utils/attachment-files';

/** The tray of one thread: add (validated), remove and retry files. */
export function useComposerAttachments(threadId: string) {
  const all = useSyncExternalStore(attachmentStore.subscribe, attachmentStore.getSnapshot);
  const items = useMemo(() => threadAttachments(all, threadId), [all, threadId]);

  const addFiles = useCallback(
    (files: readonly File[], options?: { durationSec?: number | null }) => {
      if (!threadId) return 0;
      const waiting = threadAttachments(attachmentStore.getSnapshot(), threadId).filter(
        (item) => item.sendSeq === null,
      ).length;
      const { accepted, problems } = partitionAttachments(files, MAX_TRAY_ATTACHMENTS - waiting);
      for (const problem of problems) toast.error(problem);
      attachmentStore.dispatch({
        type: 'add',
        items: accepted.map((file) => ({
          id: createId(),
          threadId,
          file,
          kind: attachmentKindOf(file.type),
          durationSec: options?.durationSec ?? null,
        })),
      });
      return accepted.length;
    },
    [threadId],
  );

  const remove = useCallback((id: string) => attachmentStore.dispatch({ type: 'remove', id }), []);
  const retry = useCallback((id: string) => attachmentStore.dispatch({ type: 'retry', id }), []);

  return {
    items,
    hasSendable: hasSendableAttachments(all, threadId),
    addFiles,
    remove,
    retry,
  };
}
