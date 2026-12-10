import { useMemo } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/utils';
import { callPhaseLabel } from '../../../call-workspace';
import { MinimizedCall } from '../../../call-workspace/components/minimized-call';
import { useMeetingParticipants } from '../../../meetings/hooks/use-meeting-participants';
import { CallDevicesDialog } from '../dialogs/call-devices-dialog';
import { CallScreenPickerDialog } from '../dialogs/call-screen-picker-dialog';
import { useCallRoomView } from '../hooks/use-call-room-view';
import { useCallStageFullscreen } from '../hooks/use-call-stage-fullscreen';
import { useCallStageTiles } from '../hooks/use-call-stage-tiles';
import { useCommunicationCallRoomData } from '../hooks/use-communication-call-room-data';
import { useCommunicationCallRoomMedia } from '../hooks/use-communication-call-room-media';
import { guestParticipants } from '../utils/call-guests';
import { canShareScreen } from '../utils/screen-share';
import { CallGuestLinkButton } from './call-guest-link-button';
import { CallPermissionNotice } from './call-permission-notice';
import { CallSidePanel } from './call-side-panel';
import { CallStatusOverlay } from './call-status-overlay';
import { CommunicationCallRoomControls } from './communication-call-room-controls';
import { CommunicationCallRoomHeader } from './communication-call-room-header';
import { CommunicationCallRoomStage } from './communication-call-room-stage';

type Props = {
  callId: string;
  answerKey?: string;
  autoJoin?: boolean;
  withVideo?: boolean;
  minimized: boolean;
  onMinimize: (value: boolean) => void;
  onClose: () => void;
};

/** The one live call, rendered as a full stage or as the minimized companion card. */
export function CommunicationCallRoom(props: Props) {
  const { callId, minimized, onMinimize } = props;
  const currentUserId = useAuthStore((state) => state.user?.id ?? '');
  const fullscreen = useCallStageFullscreen();
  const data = useCommunicationCallRoomData(callId);
  const media = useCommunicationCallRoomMedia({
    callId,
    call: data.call,
    currentUserId,
    answerKey: props.answerKey,
    joinCall: data.joinCall,
    leaveCall: data.leaveCall,
    setCallMediaState: data.setCallMediaState,
    requestCallParticipants: data.requestCallParticipants,
  });
  const view = useCallRoomView({ data, media, currentUserId, ...props });
  const roomPeople = useMeetingParticipants(media.roomRef, media.isMediaConnected);
  const guests = useMemo(() => guestParticipants(roomPeople), [roomPeople]);
  const participants = useMemo(
    () => (guests.length ? [...data.participants, ...guests] : data.participants),
    [data.participants, guests],
  );
  const stage = useCallStageTiles({
    participants,
    currentUserId,
    userLabelById: data.userLabelById,
    localVideoTrack: media.localVideoTrack,
    isVideoOff: media.isVideoOff,
    isMuted: media.isMuted,
    remoteTracks: media.remoteTracks,
    activeSpeakerUserIds: media.activeSpeakerUserIds,
    isScreenSharing: media.isScreenSharing,
  });

  const call = data.call;
  const title = (call && data.threadLabelById.get(call.threadId ?? '')) || 'Call';
  const threadType = data.threadTypeById.get(call?.threadId ?? '') ?? '';
  const group = Boolean(call?.channelId) || ['group', 'conference'].includes(threadType);
  const canShareGuestLink = threadType === 'group' && view.phase === 'connected';
  const focusedTile = stage.tiles.find((tile) => tile.focusKey === view.focusedTrackKey) ?? null;
  const showOverlay = view.phase !== 'connected' && !(view.phase === 'ringing' && group);

  if (minimized)
    return (
      <MinimizedCall
        title={title}
        status={callPhaseLabel(view.phase)}
        startedAt={view.phase === 'connected' ? (call?.startedAt ?? null) : null}
        muted={media.isMuted}
        canMute={media.isMediaConnected}
        tracks={media.remoteAudioTracks}
        expand={() => onMinimize(false)}
        mute={() => void media.onToggleMuted()}
        leave={view.leave}
      />
    );

  const fullscreenActive = fullscreen.isStageFullscreen || fullscreen.isPseudoFullscreen;
  return (
    <div
      ref={fullscreen.stageRef}
      role="region"
      aria-label={`Call with ${title}`}
      className={cn(
        'bg-chat-panel border-surface-border fixed z-50 flex min-h-0 flex-col overflow-hidden shadow-2xl',
        fullscreenActive ? 'inset-0' : 'inset-0 sm:inset-4 sm:rounded-xl sm:border',
      )}
    >
      <CommunicationCallRoomHeader
        title={title}
        video={call?.callType === 'video'}
        group={group}
        phase={view.phase}
        startedAt={call?.startedAt ?? null}
        fullscreen={fullscreenActive}
        onToggleFullscreen={() => void fullscreen.onToggleStageFullscreen()}
        onMinimize={() => onMinimize(true)}
        actions={canShareGuestLink ? <CallGuestLinkButton callId={callId} /> : null}
      />
      <div className="relative flex min-h-0 flex-1">
        <CommunicationCallRoomStage
          tiles={stage.tiles}
          screenShare={stage.screenShare}
          sharerLabel={stage.sharerLabel}
          isScreenShareLayout={stage.isScreenShareLayout}
          localVideoTrack={media.localVideoTrack}
          remoteAudioTracks={media.remoteAudioTracks}
          focusedTile={focusedTile}
          setFocusedTrackKey={view.setFocusedTrackKey}
          overlay={
            showOverlay ? (
              <CallStatusOverlay
                phase={view.phase}
                name={title}
                message={media.mediaError}
                onRetry={call ? () => void media.onJoin() : undefined}
                onClose={view.leave}
              />
            ) : null
          }
        />
        {view.panel ? (
          <CallSidePanel
            panel={view.panel}
            onClose={() => view.togglePanel(view.panel ?? 'people')}
            tiles={stage.tiles}
            data={data}
            currentUserId={currentUserId}
          />
        ) : null}
      </div>
      {media.permission ? (
        <CallPermissionNotice problem={media.permission} onRetry={view.retryPermission} />
      ) : null}
      <CommunicationCallRoomControls
        canJoin={Boolean(call) && data.isConnected && view.phase !== 'unavailable'}
        isMediaConnected={media.isMediaConnected}
        isMediaConnecting={media.isMediaConnecting}
        busy={media.togglesBusy}
        isMuted={media.isMuted}
        isVideoOff={media.isVideoOff}
        isScreenSharing={media.isScreenSharing}
        screenShareAvailable={canShareScreen()}
        panel={view.panel}
        unseenChat={data.unseenCallChatCount}
        onJoin={() => void media.onJoin()}
        onLeave={view.leave}
        onToggleMuted={() => void media.onToggleMuted()}
        onToggleVideo={() => void media.onToggleVideo()}
        onToggleScreenShare={view.toggleScreenShare}
        onOpenDevices={() => view.setDevicesOpen(true)}
        onTogglePanel={view.togglePanel}
      />
      <CallDevicesDialog
        open={view.devicesOpen}
        onOpenChange={view.setDevicesOpen}
        onRefresh={() => void media.refreshDevices()}
        fields={[
          {
            label: 'Microphone',
            value: media.selectedAudioInputDeviceId,
            devices: media.audioInputDevices,
            onChange: (value) => void media.onSelectAudioInput(value),
          },
          {
            label: 'Speaker',
            value: media.selectedAudioOutputDeviceId,
            devices: media.audioOutputDevices,
            onChange: (value) => void media.onSelectAudioOutput(value),
          },
          {
            label: 'Camera',
            value: media.selectedVideoInputDeviceId,
            devices: media.videoInputDevices,
            onChange: (value) => void media.onSelectVideoInput(value),
          },
        ]}
      />
      <CallScreenPickerDialog
        open={view.pickerOpen}
        onOpenChange={view.setPickerOpen}
        onPick={(surface) => void media.startScreenShare(surface)}
      />
    </div>
  );
}
