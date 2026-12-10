import { useState, type RefObject } from 'react';
import type { Room } from 'livekit-client';
import { toast } from 'sonner';
import {
  classifyMediaError,
  isShareCancelled,
  type CallMediaProblem,
} from '../../../call-workspace';
import type { ScreenSurface } from '../utils/screen-share';
import { screenShareOptions } from '../utils/screen-share';

type Input = {
  callId: string;
  roomRef: RefObject<Room | null>;
  connected: boolean;
  isScreenSharing: boolean;
  setIsScreenSharing: (value: boolean) => void;
  setPermission: (problem: CallMediaProblem | null) => void;
  syncLocalVideoTrack: (room: Room) => void;
  setCallMediaState: (callId: string, media: { isMuted?: boolean; isVideoOff?: boolean }) => void;
};

/** Microphone, camera and screen-share switches. Camera starts off for every join. */
export function useCallMediaToggles(input: Input) {
  const { callId, roomRef, connected } = input;
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [busy, setBusy] = useState(false);

  const run = async (task: (room: Room) => Promise<void>) => {
    const room = roomRef.current;
    if (!callId || !room || !connected || busy) return;
    setBusy(true);
    try {
      await task(room);
    } finally {
      setBusy(false);
    }
  };

  const onToggleMuted = () =>
    run(async (room) => {
      const next = !isMuted;
      try {
        await room.localParticipant.setMicrophoneEnabled(!next);
        if (roomRef.current !== room) return;
        setIsMuted(next);
        input.setPermission(null);
        input.setCallMediaState(callId, { isMuted: next });
      } catch (error) {
        if (roomRef.current === room) input.setPermission(classifyMediaError(error, 'microphone'));
      }
    });

  const onToggleVideo = () =>
    run(async (room) => {
      const next = !isVideoOff;
      try {
        await room.localParticipant.setCameraEnabled(!next);
        if (roomRef.current !== room) return;
        setIsVideoOff(next);
        input.setPermission(null);
        input.setCallMediaState(callId, { isVideoOff: next });
        input.syncLocalVideoTrack(room);
      } catch (error) {
        if (roomRef.current === room) input.setPermission(classifyMediaError(error, 'camera'));
      }
    });

  const startScreenShare = (surface: ScreenSurface) =>
    run(async (room) => {
      try {
        await room.localParticipant.setScreenShareEnabled(true, screenShareOptions(surface));
        input.setIsScreenSharing(true);
        input.setPermission(null);
      } catch (error) {
        if (isShareCancelled(error)) return;
        const problem = classifyMediaError(error, 'screen');
        if (problem.blocked) input.setPermission(problem);
        else toast.error(problem.message);
      }
    });

  const stopScreenShare = () =>
    run(async (room) => {
      try {
        await room.localParticipant.setScreenShareEnabled(false);
        input.setIsScreenSharing(false);
      } catch {
        toast.error('Screen sharing could not be stopped. Try again.');
      }
    });

  return {
    isMuted,
    isVideoOff,
    togglesBusy: busy,
    onToggleMuted,
    onToggleVideo,
    startScreenShare,
    stopScreenShare,
  };
}
