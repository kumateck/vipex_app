import { useCallback, useRef, useState } from 'react';
import { createCommunicationMessage } from '@mobile/features/communication/services';
import { notifyError } from '@mobile/lib/notify';
import { pickDocuments, pickFromGallery, takePhoto } from '../services/pick-files';
import { uploadFile } from '../services/upload-file';
import type { AttachmentUpload, PickedFile } from '../types/attachment.types';
import { attachmentKindOf, buildAttachmentMessage, isTooLarge } from '../utils/attachment-message';

type Params = {
  threadId: string;
  withAuth: <T>(run: (accessToken: string) => Promise<T>) => Promise<T>;
  /** Called after each attachment message is created, to refresh the conversation. */
  onSent: () => void | Promise<void>;
};

let nextId = 0;

/**
 * Picks files, uploads each one with progress and sends it as its own message, one after
 * another so they arrive in the order chosen. Failed files stay listed to retry or remove.
 */
export function useAttachmentSender({ threadId, withAuth, onSent }: Params) {
  const [uploads, setUploads] = useState<AttachmentUpload[]>([]);
  const files = useRef(new Map<string, PickedFile>());
  const queue = useRef<Promise<void>>(Promise.resolve());

  const patch = useCallback((id: string, change: Partial<AttachmentUpload> | null) => {
    setUploads((current) =>
      change === null
        ? current.filter((item) => item.id !== id)
        : current.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  }, []);

  const deliver = useCallback(
    (id: string) => {
      queue.current = queue.current.then(async () => {
        const file = files.current.get(id);
        if (!file || !threadId) return;
        patch(id, { state: 'uploading', progress: 0 });
        try {
          const uploaded = await withAuth((token) =>
            uploadFile(
              token,
              { file, modelType: 'communication-message', modelId: threadId },
              (p) => patch(id, { progress: p }),
            ),
          );
          await withAuth((token) =>
            createCommunicationMessage(token, buildAttachmentMessage({ threadId, file, uploaded })),
          );
          files.current.delete(id);
          patch(id, null);
          await onSent();
        } catch (error) {
          patch(id, { state: 'failed' });
          notifyError('Couldn’t send', error instanceof Error ? error.message : file.name);
        }
      });
    },
    [onSent, patch, threadId, withAuth],
  );

  const addFiles = useCallback(
    (chosen: PickedFile[]) => {
      const picked = chosen.filter((file) => !isTooLarge(file));
      const refused = chosen.length - picked.length;
      if (refused > 0) {
        notifyError(
          refused === 1 ? 'File too large' : `${refused} files too large`,
          'Each file can be up to 10 MB.',
        );
      }
      const added = picked.map((file) => {
        nextId += 1;
        const id = `upload-${nextId}`;
        files.current.set(id, file);
        return {
          id,
          name: file.name,
          kind: attachmentKindOf(file.type, file.name),
          progress: 0,
          state: 'uploading' as const,
        };
      });
      setUploads((current) => [...current, ...added]);
      added.forEach((item) => deliver(item.id));
    },
    [deliver],
  );

  const run = useCallback(
    (picker: () => Promise<PickedFile[]>) => async () => {
      try {
        addFiles(await picker());
      } catch (error) {
        notifyError('Couldn’t open', error instanceof Error ? error.message : 'Try again.');
      }
    },
    [addFiles],
  );

  const remove = useCallback(
    (id: string) => {
      files.current.delete(id);
      patch(id, null);
    },
    [patch],
  );

  return {
    uploads,
    addFiles,
    pickFromGallery: run(pickFromGallery),
    takePhoto: run(takePhoto),
    pickDocuments: run(pickDocuments),
    retry: deliver,
    remove,
  };
}

export type AttachmentSender = ReturnType<typeof useAttachmentSender>;
