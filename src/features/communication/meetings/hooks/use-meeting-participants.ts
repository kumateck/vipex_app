import { useEffect, useState, type RefObject } from 'react';
import { RoomEvent, type Room } from 'livekit-client';
import type { CallParticipant } from '../../components/communication-call-room/types/communication-call-room.types';

const EVENTS = [
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.ParticipantNameChanged,
  RoomEvent.TrackMuted,
  RoomEvent.TrackUnmuted,
  RoomEvent.TrackPublished,
  RoomEvent.TrackUnpublished,
] as const;

function readParticipants(room: Room): CallParticipant[] {
  return [...room.remoteParticipants.values()].map((participant) => ({
    userId: participant.identity,
    displayName: participant.name || 'Guest',
    joinedAt: participant.joinedAt?.toISOString() ?? '',
    isMuted: !participant.isMicrophoneEnabled,
    isVideoOff: !participant.isCameraEnabled,
  }));
}

/** People in the meeting room, read from LiveKit (meetings have no chat socket). */
export function useMeetingParticipants(roomRef: RefObject<Room | null>, connected: boolean) {
  const [participants, setParticipants] = useState<CallParticipant[]>([]);

  useEffect(() => {
    const room = roomRef.current;
    if (!connected || !room) {
      setParticipants([]);
      return;
    }
    const sync = () => setParticipants(readParticipants(room));
    sync();
    for (const event of EVENTS) room.on(event, sync);
    return () => {
      for (const event of EVENTS) room.off(event, sync);
    };
  }, [connected, roomRef]);

  return participants;
}
