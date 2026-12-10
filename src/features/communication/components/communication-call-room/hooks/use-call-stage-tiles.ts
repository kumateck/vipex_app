import { useMemo } from 'react';
import { Track, type LocalVideoTrack, type RemoteTrack } from 'livekit-client';
import type { CallParticipant, RemoteMediaTrack } from '../types/communication-call-room.types';
import { getParticipantLabel } from '../utils/communication-call-room-utils';

export type StageTile = {
  userId: string;
  label: string;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeaking: boolean;
  isDominant: boolean;
  track: LocalVideoTrack | RemoteTrack | null;
  focusKey: string | null;
};

type Input = {
  participants: CallParticipant[];
  currentUserId: string;
  userLabelById: Map<string, string>;
  localVideoTrack: LocalVideoTrack | null;
  isVideoOff: boolean;
  isMuted: boolean;
  remoteTracks: RemoteMediaTrack[];
  activeSpeakerUserIds: string[];
  isScreenSharing: boolean;
};

/** Participant tiles (you first, then by join time), speaker state and screen-share source. */
export function useCallStageTiles(input: Input) {
  const { participants, currentUserId, userLabelById, remoteTracks, activeSpeakerUserIds } = input;

  return useMemo(() => {
    const cameraByUser = new Map<string, RemoteMediaTrack>();
    const screenShares: RemoteMediaTrack[] = [];
    for (const track of remoteTracks) {
      if (track.kind !== 'video') continue;
      if (track.track.source === Track.Source.ScreenShare) screenShares.push(track);
      else if (!cameraByUser.has(track.userId)) cameraByUser.set(track.userId, track);
    }
    const speaking = new Set(activeSpeakerUserIds);
    const dominant =
      activeSpeakerUserIds.find((id) => id !== currentUserId) ?? activeSpeakerUserIds[0] ?? null;

    const byUser = new Map<string, CallParticipant>();
    for (const participant of participants) {
      if (!byUser.has(participant.userId)) byUser.set(participant.userId, participant);
    }
    byUser.set(currentUserId, {
      userId: currentUserId,
      displayName: 'You',
      joinedAt: byUser.get(currentUserId)?.joinedAt ?? '',
      isMuted: input.isMuted,
      isVideoOff: input.isVideoOff,
    });

    const tiles: StageTile[] = [...byUser.values()]
      .sort((a, b) =>
        a.userId === currentUserId
          ? -1
          : b.userId === currentUserId
            ? 1
            : a.joinedAt.localeCompare(b.joinedAt),
      )
      .map((participant) => {
        const local = participant.userId === currentUserId;
        const camera = cameraByUser.get(participant.userId);
        const track = local ? input.localVideoTrack : (camera?.track ?? null);
        const showsVideo = !participant.isVideoOff && Boolean(track);
        return {
          userId: participant.userId,
          label: getParticipantLabel({
            userId: participant.userId,
            displayName: participant.displayName,
            userLabelById,
            currentUserId,
          }),
          isMuted: participant.isMuted,
          isVideoOff: participant.isVideoOff,
          isSpeaking: speaking.has(participant.userId),
          isDominant: participant.userId === dominant && byUser.size > 2,
          track,
          focusKey: showsVideo ? (local ? 'local' : `remote:${camera?.id ?? ''}`) : null,
        };
      });

    const screenShare = screenShares[0] ?? null;
    const sharerLabel = screenShare
      ? (tiles.find((tile) => tile.userId === screenShare.userId)?.label ?? 'Someone')
      : null;
    return {
      tiles,
      screenShare,
      sharerLabel,
      isScreenShareLayout: Boolean(screenShare) || input.isScreenSharing,
    };
  }, [
    activeSpeakerUserIds,
    currentUserId,
    input.isMuted,
    input.isScreenSharing,
    input.isVideoOff,
    input.localVideoTrack,
    participants,
    remoteTracks,
    userLabelById,
  ]);
}
