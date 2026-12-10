import { useState, type ClipboardEvent, type DragEvent } from 'react';
import { toast } from 'sonner';
import {
  attachedAnnouncement,
  pasteCarriesFiles,
  transferHasFiles,
} from '../utils/attachment-files';

type Params = {
  disabled: boolean;
  /** Adds the files; returns how many were accepted. */
  onFiles: (files: readonly File[]) => number;
};

function filesFrom(data: DataTransfer) {
  const entries = Array.from(data.items ?? []);
  if (entries.some((item) => item.kind === 'file' && item.webkitGetAsEntry?.()?.isDirectory)) {
    toast.error('Folders cannot be attached. Choose the files inside instead.');
    return [];
  }
  return Array.from(data.files);
}

/** Drag-and-drop and pasted images/files for the composer, with a polite status line. */
export function useComposerTransfer({ disabled, onFiles }: Params) {
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const attach = (data: DataTransfer) => {
    const files = filesFrom(data);
    if (!files.length) return;
    const added = onFiles(files);
    if (added) setAnnouncement(attachedAnnouncement(added));
  };

  const dragOver = (event: DragEvent<HTMLElement>) => {
    if (!transferHasFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    setDragging(!disabled);
  };

  return {
    dragging: dragging && !disabled,
    announcement,
    handlers: {
      onDragEnter: dragOver,
      onDragOver: dragOver,
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setDragging(false);
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        setDragging(false);
        if (!transferHasFiles(event.dataTransfer)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!disabled) attach(event.dataTransfer);
      },
      onPaste: (event: ClipboardEvent<HTMLElement>) => {
        if (disabled || !pasteCarriesFiles(event.clipboardData)) return;
        event.preventDefault();
        attach(event.clipboardData);
      },
    },
  };
}
