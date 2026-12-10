import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { listReadState } from '../services/message-actions';
import type { ReadState } from '../types/conversation.types';

const REFRESH_MS = 20_000;

/**
 * Who has read how far in this conversation, for the read ticks. Reloads when a new message
 * arrives and every 20 seconds while the app is in front.
 */
export function useReadState(
  threadId: string,
  latestMessageId: string | null,
  withAuth: <T>(run: (accessToken: string) => Promise<T>) => Promise<T>,
) {
  const [states, setStates] = useState<ReadState[]>([]);

  useEffect(() => {
    if (!threadId) return undefined;
    let cancelled = false;
    const load = () =>
      withAuth((token) => listReadState(token, threadId))
        .then((next) => {
          if (!cancelled) setStates(Array.isArray(next) ? next : []);
        })
        .catch(() => undefined);
    void load();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void load();
    }, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [latestMessageId, threadId, withAuth]);

  return states;
}
