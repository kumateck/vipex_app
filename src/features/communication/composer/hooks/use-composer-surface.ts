import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { isRecordingActive } from '../utils/recording-state';
import { useComposerAttachments } from './use-composer-attachments';
import { useComposerTransfer } from './use-composer-transfer';
import { useVoiceRecording } from './use-voice-recording';

type Params = {
  threadId: string;
  disabled: boolean;
  /** Attachments are not offered while an existing message is edited. */
  canAttach: boolean;
  value: string;
  onChange: (value: string) => void;
  setCaret: (value: number) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
};

/**
 * Everything the composer surface does besides typing: the attachment tray, drag-and-drop
 * and paste, the file picker, inline voice notes and the emoji panel.
 */
export function useComposerSurface(params: Params) {
  const { threadId, value, onChange, setCaret, inputRef } = params;
  const attachments = useComposerAttachments(threadId);
  const { addFiles } = attachments;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);

  const voice = useVoiceRecording({
    onKeep: useCallback(
      (file: File, durationSec: number) => void addFiles([file], { durationSec }),
      [addFiles],
    ),
  });
  const recording = isRecordingActive(voice.phase);
  const locked = params.disabled || recording;
  const transfer = useComposerTransfer({
    disabled: locked || !params.canAttach,
    onFiles: addFiles,
  });

  useEffect(() => {
    if (locked) setEmojiOpen(false);
  }, [locked]);

  const insertEmoji = useCallback(
    (emoji: string) => {
      const input = inputRef.current;
      const start = input?.selectionStart ?? value.length;
      const end = input?.selectionEnd ?? value.length;
      const position = start + emoji.length;
      onChange(`${value.slice(0, start)}${emoji}${value.slice(end)}`);
      setCaret(position);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.setSelectionRange(position, position);
      });
    },
    [inputRef, onChange, setCaret, value],
  );

  const onPickFiles = (files: FileList | null) => {
    if (files?.length) addFiles(Array.from(files));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return {
    attachments,
    voice,
    transfer,
    locked,
    fileInputRef,
    openFilePicker: () => fileInputRef.current?.click(),
    onPickFiles,
    emojiOpen,
    setEmojiOpen,
    insertEmoji,
  };
}
