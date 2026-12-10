import { useEffect, useState } from 'react';

function readDraft(key: string) {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

/**
 * The unsent text of one thread, kept in browser storage so it survives reloads and thread
 * switches. Saving pauses while a message is being edited, so an edit never overwrites it.
 */
export function useComposerDraft(params: { userId: string; threadId: string; paused: boolean }) {
  const key = `communication:draft:${params.userId}:${params.threadId}`;
  const [value, setValue] = useState(() => readDraft(key));
  const enabled = Boolean(params.userId && params.threadId) && !params.paused;

  useEffect(() => {
    if (!enabled) return;
    try {
      if (value.trim()) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      /* Browser storage can be disabled. */
    }
  }, [enabled, key, value]);

  return [value, setValue] as const;
}
