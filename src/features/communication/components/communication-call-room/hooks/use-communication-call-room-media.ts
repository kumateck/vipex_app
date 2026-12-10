import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useUpdateCommunicationCallStatusMutation,
  type CommunicationCallSession,
} from '../../../api/communication.api';
import { useCallMediaToggles } from './use-call-media-toggles';
import { useCallRoomConnection } from './use-call-room-connection';
import { useCommunicationCallRoomDevices } from './use-communication-call-room-devices';

type Input = {
  callId: string;
  call: CommunicationCallSession | null;
  currentUserId: string;
  answerKey?: string;
  joinCall: (callId: string, media: { isMuted: boolean; isVideoOff: boolean }) => boolean;
  leaveCall: (callId: string) => void;
  setCallMediaState: (callId: string, media: { isMuted?: boolean; isVideoOff?: boolean }) => void;
  requestCallParticipants: (callId: string) => void;
};

/** Media for one call: LiveKit connection, toggles and devices, plus join and leave. */
export function useCommunicationCallRoomMedia(input: Input) {
  const { callId, call, currentUserId } = input;
  const connection = useCallRoomConnection(input);
  const devices = useCommunicationCallRoomDevices(connection.roomRef);
  const toggles = useCallMediaToggles({
    callId,
    roomRef: connection.roomRef,
    connected: connection.isMediaConnected,
    isScreenSharing: connection.isScreenSharing,
    setIsScreenSharing: connection.setIsScreenSharing,
    setPermission: connection.setPermission,
    syncLocalVideoTrack: connection.syncLocalVideoTrack,
    setCallMediaState: input.setCallMediaState,
  });
  const [updateCallStatus] = useUpdateCommunicationCallStatusMutation();

  const onJoin = async () => {
    if (!callId) return;
    try {
      if (!connection.isMediaConnected) {
        const connected = await connection.connect({
          muted: toggles.isMuted,
          devices: {
            audioInput: devices.selectedAudioInputDeviceId,
            videoInput: devices.selectedVideoInputDeviceId,
            audioOutput: devices.selectedAudioOutputDeviceId,
          },
        });
        if (!connected) return;
        await devices.refreshDevices();
      }
      const joinedViaSocket = input.joinCall(callId, {
        isMuted: toggles.isMuted,
        isVideoOff: true,
      });
      input.requestCallParticipants(callId);
      if (
        call &&
        !joinedViaSocket &&
        call.initiatorUserId !== currentUserId &&
        (call.status === 'pending' || call.status === 'ringing')
      ) {
        await updateCallStatus({ id: call.id, status: 'active' }).unwrap();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to join the call.');
    }
  };

  return {
    ...devices,
    ...toggles,
    roomRef: connection.roomRef,
    isMediaConnecting: connection.isMediaConnecting,
    isMediaConnected: connection.isMediaConnected,
    mediaError: connection.mediaError,
    permission: connection.permission,
    localVideoTrack: connection.localVideoTrack,
    remoteTracks: connection.remoteTracks,
    remoteVideoTracks: connection.remoteVideoTracks,
    remoteAudioTracks: connection.remoteAudioTracks,
    activeSpeakerUserIds: connection.activeSpeakerUserIds,
    isScreenSharing: connection.isScreenSharing,
    onJoin,
    onLeave: connection.disconnect,
  };
}
