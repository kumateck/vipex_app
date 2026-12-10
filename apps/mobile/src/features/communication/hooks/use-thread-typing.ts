import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MobileUserOption } from '@mobile/types/communication';
import { normalizeIdentity } from '@mobile/features/communication/utils/thread-identity';
import { getTypingUsers } from './use-communication-thread-helpers';

/** A "typing" signal clears by itself after this long without a new one. */
const TYPING_TIMEOUT_MS = 3500;

type Params = {
  threadId: string;
  currentUserIdentitySet: ReadonlySet<string>;
  usersById: Map<string, MobileUserOption>;
};

/** Who else is typing in this conversation, from the socket's typing events. */
export function useThreadTyping({ threadId, currentUserIdentitySet, usersById }: Params) {
  const [typingByUserId, setTypingByUserId] = useState<Record<string, boolean>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const onTypingUpdated = useCallback(
    (payload: { threadId: string; userId: string; isTyping: boolean }) => {
      if (payload.threadId !== threadId) return;
      const senderIdentity = normalizeIdentity(payload.userId);
      if (senderIdentity && currentUserIdentitySet.has(senderIdentity)) return;
      const key = senderIdentity || payload.userId;
      if (key && timers.current[key]) {
        clearTimeout(timers.current[key]);
        delete timers.current[key];
      }
      setTypingByUserId((prev) => ({ ...prev, [payload.userId]: payload.isTyping }));
      if (payload.isTyping && key) {
        timers.current[key] = setTimeout(() => {
          setTypingByUserId((prev) => ({ ...prev, [payload.userId]: false }));
          delete timers.current[key];
        }, TYPING_TIMEOUT_MS);
      }
    },
    [currentUserIdentitySet, threadId],
  );

  useEffect(
    () => () => {
      for (const timer of Object.values(timers.current)) clearTimeout(timer);
      timers.current = {};
    },
    [],
  );

  const typingUsers = useMemo(
    () => getTypingUsers(typingByUserId, usersById),
    [typingByUserId, usersById],
  );

  return { onTypingUpdated, typingUsers };
}
