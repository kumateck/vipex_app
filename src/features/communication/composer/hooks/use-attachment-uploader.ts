import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';
import { extractVideoThumbnailDataUrl } from '../../components/communication-chat-thread-detail/utils/communication-chat-thread-detail-media';
import { attachmentStore } from '../services/attachment-store';
import { ensureTrayPersistence } from '../services/tray-persistence';
import { uploadWithProgress } from '../services/upload-with-progress';
import type { ComposerAttachment } from '../types/composer.types';
import { nextAttachmentToSend, threadsWithRequestedSends } from '../utils/attachment-queue';
import { buildAttachmentMessage, type AttachmentMessageRequest } from '../utils/attachment-message';

type Params = {
  /** Hands a ready attachment to the outbox; resolves once that message settled. */
  sendMessage: (request: AttachmentMessageRequest, clientMessageId: string) => Promise<boolean>;
  onSent?: () => void;
};

/**
 * Drives the shared attachment queue: uploads files as soon as they are added
 * (so Send is quick), then turns requested files into messages one by one, in order. The
 * tray is saved per user, so waiting files come back after a reload.
 */
export function useAttachmentUploader({ sendMessage, onSent }: Params) {
  const items = useSyncExternalStore(attachmentStore.subscribe, attachmentStore.getSnapshot);
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const [settled, setSettled] = useState(0);
  const sendingThreads = useRef(new Set<string>());
  const latest = useRef({ sendMessage, onSent });
  latest.current = { sendMessage, onSent };

  useEffect(() => ensureTrayPersistence(userId), [userId]);

  useEffect(() => {
    for (const item of attachmentStore.getSnapshot()) {
      if (item.upload === 'pending') void uploadAttachment(item);
    }
    const current = attachmentStore.getSnapshot();
    for (const threadId of threadsWithRequestedSends(current)) {
      if (sendingThreads.current.has(threadId)) continue;
      const next = nextAttachmentToSend(current, threadId);
      if (!next?.uploaded) continue;
      sendingThreads.current.add(threadId);
      attachmentStore.dispatch({ type: 'remove', id: next.id });
      void latest.current.sendMessage(buildAttachmentMessage(next), next.id).finally(() => {
        sendingThreads.current.delete(threadId);
        latest.current.onSent?.();
        // Wake the effect for the next file of this thread.
        setSettled((count) => count + 1);
      });
    }
  }, [items, settled]);
}

async function uploadAttachment(item: ComposerAttachment) {
  // Effects can run twice (StrictMode); only the first run claims a pending file.
  if (attachmentStore.get(item.id)?.upload !== 'pending') return;
  attachmentStore.dispatch({ type: 'start', id: item.id });
  try {
    const thumbnailUrl =
      item.kind === 'video'
        ? await extractVideoThumbnailDataUrl(item.file).catch(() => null)
        : null;
    if (!attachmentStore.get(item.id)) return;
    attachmentStore.dispatch({ type: 'progress', id: item.id, progress: 0, thumbnailUrl });
    attachmentStore.dispatch({ type: 'uploading', id: item.id });
    const uploaded = await uploadWithProgress(
      {
        modelType: 'communication-message',
        modelId: item.threadId,
        fileName: item.file.name,
        file: item.file,
      },
      (percent) => {
        if (!attachmentStore.get(item.id)) return;
        attachmentStore.dispatch({
          type: 'progress',
          id: item.id,
          progress: percent,
        });
      },
    );
    if (!attachmentStore.get(item.id)) return;
    attachmentStore.dispatch({
      type: 'uploaded',
      id: item.id,
      uploaded: {
        url: uploaded.url,
        uploadId: uploaded.id,
        name: uploaded.fileName,
        contentType: uploaded.contentType,
        sizeBytes: uploaded.sizeBytes,
      },
    });
  } catch (error) {
    attachmentStore.dispatch({
      type: 'failed',
      id: item.id,
      error: getErrorMessage(error, '') || 'Upload failed.',
    });
  }
}
