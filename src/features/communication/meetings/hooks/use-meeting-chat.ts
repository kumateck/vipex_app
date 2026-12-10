import { useCallback, useEffect, useState, type RefObject } from 'react';
import { RoomEvent, type RemoteParticipant, type Room } from 'livekit-client';
import { toast } from 'sonner';
import {
  appendMeetingChat,
  decodeMeetingChat,
  encodeMeetingChat,
  MEETING_CHAT_MAX_LENGTH,
  MEETING_CHAT_TOPIC,
  type MeetingChatMessage,
} from '../utils/meeting-chat';

/**
 * In-meeting chat over the room's data channel: guests included, nothing stored. People see
 * messages sent while they are in the room; the chat is gone when the meeting ends.
 */
export function useMeetingChat(
  roomRef: RefObject<Room | null>,
  connected: boolean,
  panelOpen: boolean,
) {
  const [messages, setMessages] = useState<MeetingChatMessage[]>([]);
  const [unseen, setUnseen] = useState(0);
  const [input, setInput] = useState('');

  useEffect(() => {
    const room = roomRef.current;
    if (!connected || !room) return;
    const onData = (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      _kind?: unknown,
      topic?: string,
    ) => {
      if (topic !== MEETING_CHAT_TOPIC || !participant) return;
      const message = decodeMeetingChat(payload, participant);
      if (!message) return;
      setMessages((list) => appendMeetingChat(list, message));
      if (!panelOpen) setUnseen((count) => count + 1);
    };
    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [connected, panelOpen, roomRef]);

  useEffect(() => {
    if (panelOpen) setUnseen(0);
  }, [panelOpen]);

  const send = useCallback(async () => {
    const room = roomRef.current;
    const text = input.trim().slice(0, MEETING_CHAT_MAX_LENGTH);
    if (!room || !text) return;
    const message: MeetingChatMessage = {
      id: crypto.randomUUID(),
      senderId: room.localParticipant.identity,
      senderName: 'You',
      text,
      sentAt: new Date().toISOString(),
      own: true,
    };
    try {
      await room.localParticipant.publishData(
        encodeMeetingChat({ id: message.id, text, sentAt: message.sentAt }),
        { reliable: true, topic: MEETING_CHAT_TOPIC },
      );
      setMessages((list) => appendMeetingChat(list, message));
      setInput('');
    } catch {
      toast.error('Your message was not sent. Check your connection.');
    }
  }, [input, roomRef]);

  return { messages, unseen, input, setInput, send };
}
