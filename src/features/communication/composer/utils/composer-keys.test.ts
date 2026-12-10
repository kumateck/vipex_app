import { describe, expect, it } from 'bun:test';
import { resolveComposerKey, stepMentionIndex, type ComposerKeyInput } from './composer-keys';
import { confirmMentionNotifications } from './confirm-mentions';

const key = (overrides: Partial<ComposerKeyInput>): ComposerKeyInput => ({
  key: 'Enter',
  shiftKey: false,
  isComposing: false,
  keyCode: 13,
  mentionOptionCount: 0,
  hasContext: false,
  ...overrides,
});

describe('composer key handling', () => {
  it('sends on Enter and keeps Shift+Enter as a new line', () => {
    expect(resolveComposerKey(key({}))).toBe('send');
    expect(resolveComposerKey(key({ shiftKey: true }))).toBe('none');
  });

  it('never sends while an IME is composing', () => {
    expect(resolveComposerKey(key({ isComposing: true }))).toBe('none');
    // Safari commits a composition with keyCode 229 and isComposing already false.
    expect(resolveComposerKey(key({ keyCode: 229 }))).toBe('none');
    expect(resolveComposerKey(key({ isComposing: true, mentionOptionCount: 3 }))).toBe('none');
  });

  it('lets an open mention menu take arrows, Enter, Tab and Escape', () => {
    const open = { mentionOptionCount: 3 };
    expect(resolveComposerKey(key({ ...open, key: 'ArrowDown' }))).toBe('mention-next');
    expect(resolveComposerKey(key({ ...open, key: 'ArrowUp' }))).toBe('mention-previous');
    expect(resolveComposerKey(key({ ...open, key: 'Enter' }))).toBe('mention-pick');
    expect(resolveComposerKey(key({ ...open, key: 'Tab' }))).toBe('mention-pick');
    expect(resolveComposerKey(key({ ...open, key: 'Escape', hasContext: true }))).toBe(
      'mention-dismiss',
    );
  });

  it('leaves arrows and Tab alone when no menu is open', () => {
    expect(resolveComposerKey(key({ key: 'ArrowDown' }))).toBe('none');
    expect(resolveComposerKey(key({ key: 'Tab' }))).toBe('none');
  });

  it('cancels a reply or edit on Escape only when one is active', () => {
    expect(resolveComposerKey(key({ key: 'Escape', hasContext: true }))).toBe('cancel-context');
    expect(resolveComposerKey(key({ key: 'Escape' }))).toBe('none');
  });

  it('wraps the highlighted mention at both ends', () => {
    expect(stepMentionIndex(2, 1, 3)).toBe(0);
    expect(stepMentionIndex(0, -1, 3)).toBe(2);
    expect(stepMentionIndex(1, 1, 3)).toBe(2);
    expect(stepMentionIndex(0, 1, 0)).toBe(0);
  });
});

describe('mention notification confirm', () => {
  it('skips the question when nobody is mentioned', () => {
    let asked = false;
    const ok = confirmMentionNotifications(
      { mentionAll: false, mentionedUserIds: [] },
      (id) => id,
      () => {
        asked = true;
        return false;
      },
    );
    expect(ok).toBe(true);
    expect(asked).toBe(false);
  });

  it('names up to five people and respects a cancel', () => {
    let question = '';
    const ok = confirmMentionNotifications(
      { mentionAll: false, mentionedUserIds: ['a', 'b', 'c', 'd', 'e', 'f'] },
      (id) => id.toUpperCase(),
      (message) => {
        question = message;
        return false;
      },
    );
    expect(ok).toBe(false);
    expect(question).toContain('A, B, C, D, E and others');
  });
});
