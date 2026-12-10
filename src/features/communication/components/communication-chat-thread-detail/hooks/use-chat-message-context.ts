import { createContext, useContext } from 'react';
import type { CommunicationMessage } from '../../../api/communication.api';
import type { ReadReceiptState } from '../utils/transcript-rows';

type ReplyPreviewSender = { sender?: string; senderUserId?: string | null };

/** Everything a message row needs from the conversation, so rows take no drilled callbacks. */
export type ChatMessageContextValue = {
  currentUserId: string;
  isGroupLike: boolean;
  /** Group chats share pins: any member pins or unpins for everyone. */
  sharedPins: boolean;
  nowTs: number;
  highlightedMessageId: string | null;
  selectionActive: boolean;
  selectedIds: ReadonlySet<string>;
  senderLabel: (message: CommunicationMessage) => string;
  readReceipt: (message: CommunicationMessage) => ReadReceiptState;
  liveCallStatus: (message: CommunicationMessage) => string | null;
  /** The call a group member can still join from this call bubble, if any. */
  joinableCallId: (message: CommunicationMessage) => string | null;
  onJoinCall: (callId: string) => void;
  resolveMentionLabel: (handle: string) => string;
  resolveReplySenderLabel: (reply: ReplyPreviewSender) => string;
  registerMessageElement: (messageId: string, element: HTMLElement | null) => void;
  onJumpToMessage: (messageId: string) => void;
  onReply: (message: CommunicationMessage) => void;
  onReact: (message: CommunicationMessage, emoji: string) => void;
  onTogglePin: (message: CommunicationMessage) => void;
  onToggleStar: (message: CommunicationMessage) => void;
  onForward: (messages: CommunicationMessage[]) => void;
  onReport: (message: CommunicationMessage) => void;
  onCopyText: (messages: CommunicationMessage[]) => void;
  onStartSelection: (message: CommunicationMessage) => void;
  onToggleSelected: (message: CommunicationMessage) => void;
  onEdit: (message: CommunicationMessage) => void;
  onDelete: (message: CommunicationMessage) => void;
  onOpenVideo: (url: string, label?: string) => void;
  onOpenImage: (url: string, messageId: string) => void;
};

export const ChatMessageContext = createContext<ChatMessageContextValue | null>(null);

export function useChatMessageContext() {
  const value = useContext(ChatMessageContext);
  if (!value) throw new Error('Message rows must be rendered inside a conversation');
  return value;
}
