import { useCallback, useRef, useState } from 'react';
import { Keyboard, type TextInput } from 'react-native';
import { insertAtSelection } from '../utils/insert-text';

type Selection = { start: number; end: number };

/** The input's emoji panel, focus and cursor, kept apart from the composer's drawing. */
export function useComposerInput(params: {
  text: string;
  selection: Selection;
  setText: (value: string) => void;
  setSelection: (value: Selection) => void;
}) {
  const { text, selection, setText, setSelection } = params;
  const inputRef = useRef<TextInput | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  // Set once after an emoji is inserted so the cursor lands after it, then released.
  const [forcedSelection, setForcedSelection] = useState<Selection | undefined>(undefined);

  const toggleEmoji = useCallback(() => {
    setEmojiOpen((open) => {
      if (open) {
        inputRef.current?.focus();
        return false;
      }
      Keyboard.dismiss();
      return true;
    });
  }, []);

  const insertEmoji = useCallback(
    (emoji: string) => {
      const next = insertAtSelection(text, selection, emoji);
      setText(next.text);
      setSelection(next.selection);
      setForcedSelection(next.selection);
    },
    [selection, setSelection, setText, text],
  );

  const onSelectionChange = useCallback(
    (value: Selection) => {
      setSelection(value);
      setForcedSelection(undefined);
    },
    [setSelection],
  );

  const onFocus = useCallback(() => setEmojiOpen(false), []);

  return {
    inputRef,
    emojiOpen,
    toggleEmoji,
    insertEmoji,
    forcedSelection,
    onSelectionChange,
    onFocus,
  };
}
