import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { Room } from 'livekit-client';
import {
  buildVideoTrackByUserId,
  getLiveKitRuntime,
} from '@mobile/features/communication/hooks/voice-livekit';

type Route = 'speaker' | 'earpiece';

async function selectRoute(route: Route) {
  const { AudioSession } = await getLiveKitRuntime();
  if (Platform.OS === 'ios')
    await AudioSession.selectAudioOutput(route === 'speaker' ? 'force_speaker' : 'default');
  else await AudioSession.selectAudioOutput(route);
}

/**
 * The LiveKit side of a call: one room, the audio session, microphone, camera and speaker.
 * Video calls start on the speaker, voice calls on the earpiece, like a phone call.
 */
export function useCallMedia() {
  const roomRef = useRef<Room | null>(null);
  const [connected, setConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [videoTracks, setVideoTracks] = useState<Record<string, unknown>>({});
  const [remoteIds, setRemoteIds] = useState<string[]>([]);

  const sync = useCallback((room: Room) => {
    setVideoTracks(buildVideoTrackByUserId(room));
    setRemoteIds([...room.remoteParticipants.values()].map((item) => item.identity));
  }, []);

  const release = useCallback(async () => {
    const room = roomRef.current;
    roomRef.current = null;
    setConnected(false);
    setVideoTracks({});
    setRemoteIds([]);
    try {
      await room?.disconnect();
      const { AudioSession } = await getLiveKitRuntime();
      await AudioSession.stopAudioSession();
    } catch {
      // The room is gone either way; nothing to recover.
    }
  }, []);

  const connect = useCallback(
    async (input: {
      url: string;
      token: string;
      audio: boolean;
      video: boolean;
      /** Defaults to on for video, off (earpiece) for voice. */
      speaker?: boolean;
    }) => {
      const { AudioSession, Room, RoomEvent } = await getLiveKitRuntime();
      await release();
      await AudioSession.startAudioSession();
      const speaker = input.speaker ?? input.video;
      await selectRoute(speaker ? 'speaker' : 'earpiece').catch(() => undefined);
      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;
      const onChange = () => sync(room);
      for (const event of [
        RoomEvent.TrackSubscribed,
        RoomEvent.TrackUnsubscribed,
        RoomEvent.TrackMuted,
        RoomEvent.TrackUnmuted,
        RoomEvent.LocalTrackPublished,
        RoomEvent.LocalTrackUnpublished,
        RoomEvent.ParticipantConnected,
        RoomEvent.ParticipantDisconnected,
      ])
        room.on(event, onChange);
      room.on(RoomEvent.Disconnected, () => {
        if (roomRef.current === room) setConnected(false);
      });
      await room.connect(input.url, input.token);
      await room.localParticipant.setMicrophoneEnabled(input.audio);
      if (input.video) await room.localParticipant.setCameraEnabled(true);
      setIsMuted(!input.audio);
      setIsVideoOff(!input.video);
      setSpeakerOn(speaker);
      sync(room);
      setConnected(true);
    },
    [release, sync],
  );

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return null;
    const next = !isMuted;
    await room.localParticipant.setMicrophoneEnabled(!next);
    setIsMuted(next);
    return next;
  }, [isMuted]);

  const toggleCamera = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return null;
    const next = !isVideoOff;
    await room.localParticipant.setCameraEnabled(!next);
    setIsVideoOff(next);
    sync(room);
    return next;
  }, [isVideoOff, sync]);

  const toggleSpeaker = useCallback(async () => {
    const next = !speakerOn;
    await selectRoute(next ? 'speaker' : 'earpiece');
    setSpeakerOn(next);
  }, [speakerOn]);

  useEffect(() => () => void release(), [release]);

  return {
    /** The LiveKit room while connected; meetings read names and chat from it. */
    roomRef,
    connected,
    isMuted,
    isVideoOff,
    speakerOn,
    videoTracks,
    remoteIds,
    connect,
    release,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
  };
}

export type CallMedia = ReturnType<typeof useCallMedia>;
