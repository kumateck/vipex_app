/** Meeting chat goes over the LiveKit room's data channel, like the web app; nothing is stored. */
export const MEETING_CHAT_TOPIC = 'meeting-chat';
export const MEETING_CHAT_MAX_LENGTH = 1000;
export const MEETING_CHAT_KEEP = 200;

export type MeetingChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: string;
  own: boolean;
};

type Wire = { id: string; text: string; sentAt: string };

export function encodeMeetingChat(message: Wire) {
  return new TextEncoder().encode(JSON.stringify(message));
}

/** A chat message from another participant, or null when the data is not one. */
export function decodeMeetingChat(
  payload: Uint8Array,
  sender: { identity: string; name?: string },
): MeetingChatMessage | null {
  try {
    const value = JSON.parse(new TextDecoder().decode(payload)) as Partial<Wire>;
    const text = typeof value.text === 'string' ? value.text.trim() : '';
    if (!text || typeof value.id !== 'string') return null;
    return {
      id: value.id,
      senderId: sender.identity,
      senderName: sender.name?.trim() || 'Guest',
      text: text.slice(0, MEETING_CHAT_MAX_LENGTH),
      sentAt: typeof value.sentAt === 'string' ? value.sentAt : new Date().toISOString(),
      own: false,
    };
  } catch {
    return null;
  }
}

/** Appends a message once (by id), keeping only the latest messages. */
export function appendMeetingChat(list: MeetingChatMessage[], message: MeetingChatMessage) {
  if (list.some((item) => item.id === message.id)) return list;
  return [...list, message].slice(-MEETING_CHAT_KEEP);
}
