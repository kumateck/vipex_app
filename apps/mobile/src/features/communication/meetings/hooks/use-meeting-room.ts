import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import { useCallMedia } from '@mobile/features/communication/calls/hooks/use-call-media';
import { ensureCallPermissions } from '@mobile/features/communication/calls/services/call-permissions';
import { setHangUpHandler } from '@mobile/features/communication/calls/services/call-notification-actions';
import {
  startOngoingCallNotification,
  stopOngoingCallNotification,
} from '@mobile/features/communication/calls/services/call-notifications';
import { closeMeeting } from '../services/meetings-api';
import type { JoinedMeeting } from '../types/meeting.types';
import { meetingPeople } from '../utils/meeting-people';
import { useMeetingChat } from './use-meeting-chat';
import { useMeetingLobby } from './use-meeting-lobby';

export type MeetingPanel = 'people' | 'chat' | null;

/**
 * The meeting room: connects to its LiveKit room with the microphone on and the camera off,
 * on the speaker; people, chat, the host's lobby, leaving and ending for everyone.
 */
export function useMeetingRoom(meeting: JoinedMeeting, onLeft: () => void) {
  const { withAuth } = useAuth();
  const media = useCallMedia();
  const [status, setStatus] = useState<'connecting' | 'connected' | 'failed'>('connecting');
  const [panel, setPanel] = useState<MeetingPanel>(null);
  const [ending, setEnding] = useState(false);
  const chat = useMeetingChat(media.roomRef, media.connected, panel === 'chat');
  const lobby = useMeetingLobby(meeting.meetingId, meeting.isHost);
  const left = useRef(false);

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    void media.release();
    onLeft();
  }, [media, onLeft]);

  const connect = useCallback(async () => {
    setStatus('connecting');
    try {
      const access = await ensureCallPermissions(false);
      if (!access.microphone) throw new Error('Allow the microphone to join meetings.');
      await media.connect({
        url: meeting.livekit.livekitUrl,
        token: meeting.livekit.token,
        audio: true,
        video: false,
        speaker: true,
      });
      setStatus('connected');
    } catch (cause) {
      setStatus('failed');
      notifyError(
        'Meeting',
        getMobileErrorMessage(cause, '') || 'Could not connect to the meeting.',
      );
    }
    // One connection per joined meeting; media functions are stable.
  }, [meeting.livekit.livekitUrl, meeting.livekit.token]);

  useEffect(() => {
    void connect();
  }, [connect]);

  // Keeps the microphone (and camera) working in the background; Hang up there leaves.
  useEffect(() => {
    if (!media.connected) return undefined;
    const id = meeting.meetingId;
    const unregister = setHangUpHandler(id, leave);
    void startOngoingCallNotification({ callId: id, title: meeting.title, video: true }).catch(
      () => undefined,
    );
    return () => {
      unregister();
      void stopOngoingCallNotification().catch(() => undefined);
    };
  }, [leave, media.connected, meeting.meetingId, meeting.title]);

  const endForEveryone = useCallback(async () => {
    setEnding(true);
    try {
      await withAuth((token) => closeMeeting(token, meeting.meetingId, 'end'));
      leave();
    } catch (cause) {
      notifyError('Meeting', getMobileErrorMessage(cause, '') || 'Could not end the meeting.');
    } finally {
      setEnding(false);
    }
  }, [leave, meeting.meetingId, withAuth]);

  const toggleCamera = useCallback(async () => {
    if (media.isVideoOff) {
      const access = await ensureCallPermissions(true);
      if (!access.camera) {
        notifyError('Camera', 'Allow the camera to turn it on.');
        return;
      }
    }
    await media.toggleCamera().catch(() => notifyError('Camera', 'Could not change the camera.'));
  }, [media]);

  const identity = meeting.livekit.identity;
  // Re-read whenever LiveKit reports a change (people, tracks, mute).
  const people = useMemo(
    () => meetingPeople(media.roomRef.current, { id: identity, muted: media.isMuted }),
    [identity, media.isMuted, media.remoteIds, media.videoTracks, media.roomRef],
  );

  return {
    media,
    status,
    retry: connect,
    people,
    panel,
    togglePanel: (next: Exclude<MeetingPanel, null>) =>
      setPanel((current) => (current === next ? null : next)),
    closePanel: () => setPanel(null),
    chat,
    lobby,
    ending,
    leave,
    endForEveryone,
    toggleMute: () =>
      void media.toggleMute().catch(() => notifyError('Microphone', 'Could not change it.')),
    toggleSpeaker: () =>
      void media.toggleSpeaker().catch(() => notifyError('Speaker', 'Could not change audio.')),
    toggleCamera: () => void toggleCamera(),
  };
}
