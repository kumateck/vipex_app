import { RoomEvent, Track, type Room } from 'livekit-client';
import type { Dispatch, SetStateAction } from 'react';
import type { RemoteMediaTrack } from '../types/communication-call-room.types';
import { toRemoteKind } from './communication-call-room-utils';

export function observeCallRoom(
  room: Room,
  {
    setIsMediaConnected,
    syncLocalVideoTrack,
    setRemoteTracks,
    setActiveSpeakerUserIds,
    setIsScreenSharing,
    onDisconnected,
  }: {
    setIsMediaConnected: (connected: boolean) => void;
    syncLocalVideoTrack: () => void;
    setRemoteTracks: Dispatch<SetStateAction<RemoteMediaTrack[]>>;
    setActiveSpeakerUserIds: (ids: string[]) => void;
    setIsScreenSharing: (sharing: boolean) => void;
    onDisconnected: () => void;
  },
) {
  const syncScreenShareState = () => {
    const hasScreenShare = [...room.localParticipant.videoTrackPublications.values()].some(
      (publication) =>
        publication.track &&
        publication.source === Track.Source.ScreenShare &&
        !publication.isMuted,
    );
    setIsScreenSharing(hasScreenShare);
  };

  room.on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
    setRemoteTracks((prev) => {
      const trackId = track.sid ?? `${participant.identity}-${track.kind}-${Date.now()}`;
      const next = prev.filter((item) => item.id !== trackId);
      next.push({
        id: trackId,
        userId: participant.identity,
        kind: toRemoteKind(track.kind),
        track,
      });
      return next;
    });
  });

  room.on(RoomEvent.TrackUnsubscribed, (track) => {
    setRemoteTracks((prev) => prev.filter((item) => item.id !== track.sid));
  });

  room.on(RoomEvent.Disconnected, () => {
    setIsMediaConnected(false);
    onDisconnected();
    setRemoteTracks([]);
    setActiveSpeakerUserIds([]);
    setIsScreenSharing(false);
  });

  room.on(RoomEvent.LocalTrackPublished, () => {
    syncLocalVideoTrack();
    syncScreenShareState();
  });

  room.on(RoomEvent.LocalTrackUnpublished, () => {
    syncLocalVideoTrack();
    syncScreenShareState();
  });

  room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
    setActiveSpeakerUserIds(speakers.map((participant) => participant.identity));
  });

  return syncScreenShareState;
}

export function disconnectCallRoom(room: Room | null) {
  if (!room) return;
  room.removeAllListeners();
  void room.disconnect();
}
