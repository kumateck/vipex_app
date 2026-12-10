import { createContext, useContext, type PropsWithChildren } from 'react';
import type { ThreadCalls } from '../hooks/use-thread-calls';

const ThreadCallsContext = createContext<ThreadCalls | null>(null);

/** Gives call cards deep in the message list the conversation's live calls. */
export function ThreadCallsProvider({
  value,
  children,
}: PropsWithChildren<{ value: ThreadCalls }>) {
  return <ThreadCallsContext.Provider value={value}>{children}</ThreadCallsContext.Provider>;
}

/** Null outside a conversation; the card then shows only what the message stored. */
export function useThreadCallsContext() {
  return useContext(ThreadCallsContext);
}
