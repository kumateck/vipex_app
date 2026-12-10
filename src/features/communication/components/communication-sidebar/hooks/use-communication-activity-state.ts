import { useAuthStore } from '@/stores/auth-store';
import { useEffect, useRef, useState } from 'react';
import { useCommunicationSocket } from '@/features/communication/hooks/use-communication-socket';

type UseCommunicationActivityStateInput = {
  currentUserIdentitySet: Set<string>;
};

function normalizeIdentity(value?: string | null) {
  return (value ?? '').trim().toLowerCase();
}

export function useCommunicationActivityState({
  currentUserIdentitySet,
}: UseCommunicationActivityStateInput) {
  const [typingUserIdsByThread, setTypingUserIdsByThread] = useState<Record<string, string[]>>({});
  const userId = useAuthStore((state) => state.user?.id);
  const draftPrefix = `communication:draft:${userId ?? ''}:`;
  const [draftByThreadId, setDraftByThreadId] = useState<Record<string, string>>({});
  const typingTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hydrateDrafts = () => {
      const next: Record<string, string> = {};
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key || !key.startsWith(draftPrefix)) continue;
        const threadId = key.slice(draftPrefix.length);
        const value = window.localStorage.getItem(key);
        if (threadId && value?.trim()) next[threadId] = value.trim();
      }
      setDraftByThreadId(next);
    };

    const onStorage = (event: StorageEvent) => {
      if (!event.key || !event.key.startsWith(draftPrefix)) return;
      hydrateDrafts();
    };

    hydrateDrafts();
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, [draftPrefix]);

  useCommunicationSocket({
    onTypingUpdated: ({ threadId, userId, isTyping }) => {
      if (currentUserIdentitySet.has(normalizeIdentity(userId))) return;

      const timerKey = `${threadId}:${userId}`;
      const timers = typingTimersRef.current;
      if (timers[timerKey]) {
        clearTimeout(timers[timerKey]);
        delete timers[timerKey];
      }

      setTypingUserIdsByThread((prev) => {
        const current = new Set(prev[threadId] ?? []);
        if (isTyping) current.add(userId);
        else current.delete(userId);
        return { ...prev, [threadId]: [...current] };
      });

      if (isTyping) {
        timers[timerKey] = setTimeout(() => {
          setTypingUserIdsByThread((prev) => {
            const current = new Set(prev[threadId] ?? []);
            current.delete(userId);
            return { ...prev, [threadId]: [...current] };
          });
          delete timers[timerKey];
        }, 2200);
      }
    },
  });

  useEffect(() => {
    return () => {
      for (const timer of Object.values(typingTimersRef.current)) {
        clearTimeout(timer);
      }
      typingTimersRef.current = {};
    };
  }, []);

  return {
    typingUserIdsByThread,
    draftByThreadId,
  };
}
