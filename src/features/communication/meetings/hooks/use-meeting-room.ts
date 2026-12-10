import { useEffect, useRef, useState } from 'react';
import type { RoomToken } from '../../components/communication-call-room/hooks/use-call-room-connection';
import { useCallStageTiles } from '../../components/communication-call-room/hooks/use-call-stage-tiles';
import { useMeetingChat } from './use-meeting-chat';
import { useMeetingLobby } from './use-meeting-lobby';
import { useMeetingMedia } from './use-meeting-media';

const NO_LABELS = new Map<string, string>();

type Input = {
  meetingId: string;
  identity: string;
  isHost: boolean;
  getToken: () => Promise<RoomToken>;
  onLeave: () => void;
};

/** Everything the meeting room shows: media, tiles, panels, lobby and leaving. */
export function useMeetingRoom(input: Input) {
  const media = useMeetingMedia({ meetingKey: input.meetingId, getToken: input.getToken });
  const { connection, toggles } = media;
  const lobby = useMeetingLobby(input.meetingId, input.isHost);
  const [panel, setPanel] = useState<'people' | 'chat' | null>(null);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [focusedTrackKey, setFocusedTrackKey] = useState<string | null>(null);
  const started = useRef(false);
  const chat = useMeetingChat(connection.roomRef, connection.isMediaConnected, panel === 'chat');

  const stage = useCallStageTiles({
    participants: media.participants,
    currentUserId: input.identity,
    userLabelById: NO_LABELS,
    localVideoTrack: connection.localVideoTrack,
    isVideoOff: toggles.isVideoOff,
    isMuted: toggles.isMuted,
    remoteTracks: connection.remoteTracks,
    activeSpeakerUserIds: connection.activeSpeakerUserIds,
    isScreenSharing: connection.isScreenSharing,
  });
  const focusedTile = stage.tiles.find((tile) => tile.focusKey === focusedTrackKey) ?? null;

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void media.join();
  }, [media]);

  const leave = () => {
    connection.disconnect();
    input.onLeave();
  };

  const toggleScreenShare = () => {
    if (connection.isScreenSharing) void toggles.stopScreenShare();
    else setPickerOpen(true);
  };

  const retryPermission = () => {
    const device = connection.permission?.device;
    if (device === 'camera') void toggles.onToggleVideo();
    else if (device === 'screen') setPickerOpen(true);
    else if (connection.isMediaConnected) void toggles.onToggleMuted();
    else void media.join();
  };

  return {
    ...media,
    lobby,
    chat,
    stage,
    focusedTile,
    setFocusedTrackKey,
    panel,
    togglePanel: (next: 'people' | 'chat') =>
      setPanel((current) => (current === next ? null : next)),
    devicesOpen,
    setDevicesOpen,
    pickerOpen,
    setPickerOpen,
    toggleScreenShare,
    retryPermission,
    leave,
  };
}
