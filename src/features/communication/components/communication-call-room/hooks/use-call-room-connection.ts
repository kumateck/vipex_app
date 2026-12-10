import { useEffect, useMemo, useRef, useState } from 'react';
import { Room, Track, type LocalVideoTrack } from 'livekit-client';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useCreateCommunicationCallLivekitTokenMutation,
  useJoinVoiceChannelMutation,
  type CommunicationCallSession,
} from '../../../api/communication.api';
import { classifyMediaError, type CallMediaProblem } from '../../../call-workspace';
import type { RemoteMediaTrack } from '../types/communication-call-room.types';
import { disconnectCallRoom, observeCallRoom } from '../utils/call-room-listeners';

const MEDIA_ERROR_NAMES = new Set([
  'NotAllowedError',
  'NotFoundError',
  'NotReadableError',
  'OverconstrainedError',
  'SecurityError',
]);

type DeviceIds = { audioInput: string; videoInput: string; audioOutput: string };
export type RoomToken = { livekitUrl: string; token: string };

/** LiveKit room lifecycle: token, connect, remote tracks, speakers and disconnect. */
export function useCallRoomConnection(input: {
  callId: string;
  call: CommunicationCallSession | null;
  answerKey?: string;
  leaveCall: (callId: string) => void;
  /** Supplies the room token directly (meetings); otherwise it comes from the call session. */
  getToken?: () => Promise<RoomToken>;
}) {
  const { callId, call, answerKey, leaveCall, getToken } = input;
  const roomRef = useRef<Room | null>(null);
  const attemptRef = useRef(0);
  const connectingRef = useRef(false);
  const [isMediaConnecting, setIsMediaConnecting] = useState(false);
  const [isMediaConnected, setIsMediaConnected] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [permission, setPermission] = useState<CallMediaProblem | null>(null);
  const [localVideoTrack, setLocalVideoTrack] = useState<LocalVideoTrack | null>(null);
  const [remoteTracks, setRemoteTracks] = useState<RemoteMediaTrack[]>([]);
  const [activeSpeakerUserIds, setActiveSpeakerUserIds] = useState<string[]>([]);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const remoteVideoTracks = useMemo(
    () => remoteTracks.filter((row) => row.kind === 'video'),
    [remoteTracks],
  );
  const remoteAudioTracks = useMemo(
    () => remoteTracks.filter((row) => row.kind === 'audio'),
    [remoteTracks],
  );

  const [createLivekitToken] = useCreateCommunicationCallLivekitTokenMutation();
  const [joinVoiceChannel] = useJoinVoiceChannelMutation();

  const syncLocalVideoTrack = (room: Room) => {
    for (const publication of room.localParticipant.videoTrackPublications.values()) {
      if (publication.track && publication.track.kind === Track.Kind.Video) {
        setLocalVideoTrack(publication.track as LocalVideoTrack);
        return;
      }
    }
    setLocalVideoTrack(null);
  };

  const resetMediaState = () => {
    disconnectCallRoom(roomRef.current);
    roomRef.current = null;
    setIsMediaConnected(false);
    setLocalVideoTrack(null);
    setRemoteTracks([]);
    setIsScreenSharing(false);
    setActiveSpeakerUserIds([]);
  };

  useEffect(
    () => () => {
      leaveCall(callId);
      attemptRef.current += 1;
      connectingRef.current = false;
      disconnectCallRoom(roomRef.current);
      roomRef.current = null;
    },
    [callId, leaveCall],
  );

  const connect = async (options: { muted: boolean; devices: DeviceIds }) => {
    if ((!call && !getToken) || connectingRef.current) return false;
    connectingRef.current = true;
    const attempt = ++attemptRef.current;
    const isCurrent = () => attemptRef.current === attempt;
    setMediaError(null);
    setPermission(null);
    setIsMediaConnecting(true);
    try {
      const token = getToken
        ? await getToken()
        : call!.channelId
          ? (await joinVoiceChannel({ channelId: call!.channelId }).unwrap()).livekit
          : await createLivekitToken({ id: call!.id, answerKey }).unwrap();
      if (!isCurrent()) return false;
      disconnectCallRoom(roomRef.current);
      const room = new Room();
      roomRef.current = room;
      const syncScreenShareState = observeCallRoom(room, {
        setIsMediaConnected,
        syncLocalVideoTrack: () => syncLocalVideoTrack(room),
        setRemoteTracks,
        setActiveSpeakerUserIds,
        setIsScreenSharing,
        onDisconnected: () => setLocalVideoTrack(null),
      });
      await room.connect(token.livekitUrl, token.token);
      if (!isCurrent()) {
        disconnectCallRoom(room);
        return false;
      }
      const { audioInput, videoInput, audioOutput } = options.devices;
      if (audioInput) await room.switchActiveDevice('audioinput', audioInput);
      if (videoInput) await room.switchActiveDevice('videoinput', videoInput);
      if (audioOutput) await room.switchActiveDevice('audiooutput', audioOutput).catch(() => false);
      if (!isCurrent()) return false;
      await room.localParticipant.setMicrophoneEnabled(!options.muted);
      if (!isCurrent()) return false;
      syncLocalVideoTrack(room);
      syncScreenShareState();
      if (!isCurrent()) return false;
      setIsMediaConnected(true);
      return true;
    } catch (error) {
      if (!isCurrent()) return false;
      resetMediaState();
      const name = error instanceof Error ? error.name : '';
      if (MEDIA_ERROR_NAMES.has(name)) setPermission(classifyMediaError(error, 'microphone'));
      else setMediaError(getErrorMessage(error, '') || 'Unable to connect to the call.');
      return false;
    } finally {
      if (isCurrent()) {
        connectingRef.current = false;
        setIsMediaConnecting(false);
      }
    }
  };

  const disconnect = () => {
    attemptRef.current += 1;
    connectingRef.current = false;
    setIsMediaConnecting(false);
    leaveCall(callId);
    resetMediaState();
  };

  return {
    roomRef,
    connect,
    disconnect,
    isMediaConnecting,
    isMediaConnected,
    mediaError,
    permission,
    setPermission,
    localVideoTrack,
    syncLocalVideoTrack,
    remoteTracks,
    remoteVideoTracks,
    remoteAudioTracks,
    activeSpeakerUserIds,
    isScreenSharing,
    setIsScreenSharing,
  };
}
