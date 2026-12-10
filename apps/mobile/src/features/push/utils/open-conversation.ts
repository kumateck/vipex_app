/** The conversation on screen, so a push for it does not also show an in-app notice. */
let openThreadId: string | null = null;

export function setOpenConversation(threadId: string | null) {
  openThreadId = threadId;
}

/** Marks a conversation as open until the returned function is called. */
export function markConversationOpen(threadId: string) {
  setOpenConversation(threadId);
  return () => {
    if (openThreadId === threadId) setOpenConversation(null);
  };
}

export function isConversationOpen(threadId: string | undefined) {
  return Boolean(threadId) && threadId === openThreadId;
}
