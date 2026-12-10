import type { ComposerKeyAction } from '../types/composer.types';

export type ComposerKeyInput = {
  key: string;
  shiftKey: boolean;
  /** `nativeEvent.isComposing` — true while an IME (Chinese, Japanese, Korean…) is composing. */
  isComposing: boolean;
  /** Safari reports IME commits as keyCode 229 with isComposing already false. */
  keyCode: number;
  mentionOptionCount: number;
  hasContext: boolean;
};

/**
 * Decides what one key press in the composer does. Pure so it can be tested without a DOM.
 * Enter sends, Shift+Enter keeps the newline, IME composition never sends, and an open
 * mention menu takes the arrows, Enter, Tab and Escape first.
 */
export function resolveComposerKey(input: ComposerKeyInput): ComposerKeyAction {
  if (input.isComposing || input.keyCode === 229) return 'none';
  if (input.mentionOptionCount > 0) {
    if (input.key === 'ArrowDown') return 'mention-next';
    if (input.key === 'ArrowUp') return 'mention-previous';
    if (input.key === 'Enter' || input.key === 'Tab') return 'mention-pick';
    if (input.key === 'Escape') return 'mention-dismiss';
  }
  if (input.key === 'Escape' && input.hasContext) return 'cancel-context';
  if (input.key === 'Enter' && !input.shiftKey) return 'send';
  return 'none';
}

/** Moves the highlighted mention, wrapping at both ends. */
export function stepMentionIndex(current: number, step: 1 | -1, count: number) {
  if (count <= 0) return 0;
  return (((current + step) % count) + count) % count;
}
