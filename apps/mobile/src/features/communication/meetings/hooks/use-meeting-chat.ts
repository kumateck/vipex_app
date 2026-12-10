import { useCallback, useEffect, useState, type RefObject } from 'react';
import { RoomEvent, type RemoteParticipant, type Room } from 'livekit-client';
import { notifyError } from '@mobile/lib/notify';
import { newAnswerKey } from '@mobile/features/communication/calls/utils/answer-key';
import {
  appendMeetingChat,
  decodeMeetingChat,
  encodeMeetingChat,
  MEETING_CHAT_MAX_LENGTH,
  MEETING_CHAT_TOPIC,
  type MeetingChatMessage,
} from '../utils/meeting-chat';

/**
 * Meeting chat over the room's data channel, shared with web and guests; nothing is stored.
 * People see messages sent while they are in the room.
 */
export function useMeetingChat(roomRef: RefObject<Room | null>, connected: boolean, open: boolean) {
  const [messages, setMessages] = useState<MeetingChatMessage[]>([]);
  const [unseen, setUnseen] = useState(0);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const room = roomRef.current;
    if (!connected || !room) return undefined;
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
      if (!open) setUnseen((count) => count + 1);
    };
    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [connected, open, roomRef]);

  useEffect(() => {
    if (open) setUnseen(0);
  }, [open]);

  const send = useCallback(async () => {
    const room = roomRef.current;
    const text = input.trim().slice(0, MEETING_CHAT_MAX_LENGTH);
    if (!room || !text || sending) return;
    const message: MeetingChatMessage = {
      id: newAnswerKey(),
      senderId: room.localParticipant.identity,
      senderName: 'You',
      text,
      sentAt: new Date().toISOString(),
      own: true,
    };
    setSending(true);
    try {
      await room.localParticipant.publishData(
        encodeMeetingChat({ id: message.id, text, sentAt: message.sentAt }),
        { reliable: true, topic: MEETING_CHAT_TOPIC },
      );
      setMessages((list) => appendMeetingChat(list, message));
      setInput('');
    } catch {
      notifyError('Chat', 'Your message was not sent. Check your connection.');
    } finally {
      setSending(false);
    }
  }, [input, roomRef, sending]);

  return { messages, unseen, input, setInput, send, sending };
}
