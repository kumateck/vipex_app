import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import type { UserOption } from '@/features/users/api/users.api';
import type { MentionSuggestion } from '../../components/communication-chat-thread-detail/types/communication-chat-thread-detail.types';
import {
  buildMentionSuggestions,
  getActiveMentionQuery,
} from '../../components/communication-chat-thread-detail/utils/communication-chat-thread-detail-mentions';
import { stepMentionIndex } from '../utils/composer-keys';

type Params = {
  value: string;
  setValue: (value: string) => void;
  userOptions: UserOption[];
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** False hides the menu entirely (direct chats have no mentions). Defaults to true. */
  enabled?: boolean;
};

/** The @mention menu for the text before the caret; Escape hides it until the next @. */
export function useComposerMentions({
  value,
  setValue,
  userOptions,
  inputRef,
  enabled = true,
}: Params) {
  const [caret, setCaret] = useState(value.length);
  const [highlight, setHighlight] = useState({ key: '', index: 0 });
  const [dismissedStart, setDismissedStart] = useState<number | null>(null);
  const pendingCaret = useRef<number | null>(null);

  const query = useMemo(
    () => (enabled ? getActiveMentionQuery(value, caret) : null),
    [caret, enabled, value],
  );
  const suggestions = useMemo(
    () =>
      query && query.start !== dismissedStart ? buildMentionSuggestions(userOptions, query) : [],
    [dismissedStart, query, userOptions],
  );
  const queryKey = query ? `${query.start}:${query.query}` : '';
  const activeIndex =
    highlight.key === queryKey ? Math.min(highlight.index, Math.max(0, suggestions.length - 1)) : 0;

  const move = useCallback(
    (step: 1 | -1) =>
      setHighlight({
        key: queryKey,
        index: stepMentionIndex(activeIndex, step, suggestions.length),
      }),
    [activeIndex, queryKey, suggestions.length],
  );

  const dismiss = useCallback(() => setDismissedStart(query?.start ?? null), [query?.start]);

  const restoreCaret = useCallback(
    (position: number) => {
      pendingCaret.current = position;
      requestAnimationFrame(() => {
        const input = inputRef.current;
        if (!input || pendingCaret.current === null) return;
        input.focus();
        input.setSelectionRange(pendingCaret.current, pendingCaret.current);
        pendingCaret.current = null;
      });
    },
    [inputRef],
  );

  const replaceRange = useCallback(
    (start: number, end: number, text: string) => {
      const next = `${value.slice(0, start)}${text}${value.slice(end)}`;
      const position = start + text.length;
      setValue(next);
      setCaret(position);
      restoreCaret(position);
    },
    [restoreCaret, setValue, value],
  );

  const insert = useCallback(
    (suggestion: MentionSuggestion) => {
      if (!query) return;
      replaceRange(query.start, query.end, `@${suggestion.insertHandle} `);
    },
    [query, replaceRange],
  );

  return {
    caret,
    setCaret,
    suggestions,
    activeIndex,
    isOpen: suggestions.length > 0,
    move,
    dismiss,
    insert,
  };
}
