import { useCallback, useRef } from 'react';
import { useCallMediaToggles } from '../../components/communication-call-room/hooks/use-call-media-toggles';
import {
  useCallRoomConnection,
  type RoomToken,
} from '../../components/communication-call-room/hooks/use-call-room-connection';
import { useCommunicationCallRoomDevices } from '../../components/communication-call-room/hooks/use-communication-call-room-devices';
import { useMeetingParticipants } from './use-meeting-participants';

const NOOP = () => {};

/**
 * Media for a meeting room: the shared LiveKit connection, devices and switches.
 * `getToken` is called on every connect, so a retry asks the server again.
 */
export function useMeetingMedia(input: { meetingKey: string; getToken: () => Promise<RoomToken> }) {
  const getTokenRef = useRef(input.getToken);
  getTokenRef.current = input.getToken;
  const getToken = useCallback(() => getTokenRef.current(), []);

  const connection = useCallRoomConnection({
    callId: input.meetingKey,
    call: null,
    leaveCall: NOOP,
    getToken,
  });
  const devices = useCommunicationCallRoomDevices(connection.roomRef);
  const toggles = useCallMediaToggles({
    callId: input.meetingKey,
    roomRef: connection.roomRef,
    connected: connection.isMediaConnected,
    isScreenSharing: connection.isScreenSharing,
    setIsScreenSharing: connection.setIsScreenSharing,
    setPermission: connection.setPermission,
    syncLocalVideoTrack: connection.syncLocalVideoTrack,
    setCallMediaState: NOOP,
  });
  const participants = useMeetingParticipants(connection.roomRef, connection.isMediaConnected);

  const join = async () => {
    const connected = await connection.connect({
      muted: toggles.isMuted,
      devices: {
        audioInput: devices.selectedAudioInputDeviceId,
        videoInput: devices.selectedVideoInputDeviceId,
        audioOutput: devices.selectedAudioOutputDeviceId,
      },
    });
    if (connected) await devices.refreshDevices();
    return connected;
  };

  return { connection, devices, toggles, participants, join };
}
