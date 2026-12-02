import { useRef } from 'react';

export function useBookingRequest() {
  const pending = useRef<{ payload: string; key: Promise<string> } | null>(null);

  return {
    async identify<T extends object>(body: T, issue: () => string | Promise<string>) {
      const payload = JSON.stringify(body);
      if (pending.current?.payload !== payload) {
        pending.current = { payload, key: Promise.resolve().then(issue) };
      }
      const request = pending.current;
      try {
        return { ...body, requestId: await request.key };
      } catch (error) {
        if (pending.current === request) pending.current = null;
        throw error;
      }
    },
    reset() {
      pending.current = null;
    },
  };
}
