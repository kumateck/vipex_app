import { toast } from 'sonner';
import { CallPermissionNotice } from '../../../components/communication-call-room/components/call-permission-notice';
import { CommunicationCallRoomControls } from '../../../components/communication-call-room/components/communication-call-room-controls';
import { CommunicationCallRoomStage } from '../../../components/communication-call-room/components/communication-call-room-stage';
import { CallDevicesDialog } from '../../../components/communication-call-room/dialogs/call-devices-dialog';
import { CallScreenPickerDialog } from '../../../components/communication-call-room/dialogs/call-screen-picker-dialog';
import type { RoomToken } from '../../../components/communication-call-room/hooks/use-call-room-connection';
import { canShareScreen } from '../../../components/communication-call-room/utils/screen-share';
import { useMeetingRoom } from '../../hooks/use-meeting-room';
import { MeetingChatPanel } from './meeting-chat-panel';
import { MeetingPeoplePanel } from './meeting-people-panel';
import { MeetingRoomHeader } from './meeting-room-header';

type Props = {
  meetingId: string;
  title: string;
  identity: string;
  isHost: boolean;
  shareLink: string;
  getToken: () => Promise<RoomToken>;
  onLeave: () => void;
};

/** Full-screen meeting room built from the call stage, controls and dialogs. */
export function MeetingRoom(props: Props) {
  const room = useMeetingRoom(props);
  const { connection, toggles, devices, stage } = room;

  const copyLink = () => {
    void navigator.clipboard
      .writeText(props.shareLink)
      .then(() => toast.success('Meeting link copied'))
      .catch(() => toast.error('Could not copy the link'));
  };

  return (
    <div
      role="region"
      aria-label={`Meeting: ${props.title}`}
      className="bg-chat-panel fixed inset-0 z-50 flex min-h-0 flex-col overflow-hidden"
    >
      <MeetingRoomHeader
        title={props.title}
        people={stage.tiles.length}
        connected={connection.isMediaConnected}
        onCopyLink={copyLink}
      />
      <div className="relative flex min-h-0 flex-1">
        <CommunicationCallRoomStage
          tiles={stage.tiles}
          screenShare={stage.screenShare}
          sharerLabel={stage.sharerLabel}
          isScreenShareLayout={stage.isScreenShareLayout}
          localVideoTrack={connection.localVideoTrack}
          remoteAudioTracks={connection.remoteAudioTracks}
          focusedTile={room.focusedTile}
          setFocusedTrackKey={room.setFocusedTrackKey}
          overlay={
            connection.mediaError ? (
              <p role="alert" className="text-call-stage-foreground max-w-sm text-center text-sm">
                {connection.mediaError}
              </p>
            ) : null
          }
        />
        {room.panel === 'people' ? (
          <MeetingPeoplePanel
            tiles={stage.tiles}
            waiting={room.lobby.waiting}
            deciding={room.lobby.deciding}
            onDecide={(id, decision) => void room.lobby.decide(id, decision)}
            onClose={() => room.togglePanel('people')}
          />
        ) : null}
        {room.panel === 'chat' ? (
          <MeetingChatPanel chat={room.chat} onClose={() => room.togglePanel('chat')} />
        ) : null}
      </div>
      {connection.permission ? (
        <CallPermissionNotice problem={connection.permission} onRetry={room.retryPermission} />
      ) : null}
      <CommunicationCallRoomControls
        canJoin
        isMediaConnected={connection.isMediaConnected}
        isMediaConnecting={connection.isMediaConnecting}
        busy={toggles.togglesBusy}
        isMuted={toggles.isMuted}
        isVideoOff={toggles.isVideoOff}
        isScreenSharing={connection.isScreenSharing}
        screenShareAvailable={canShareScreen()}
        panel={room.panel}
        unseenChat={room.chat.unseen}
        waitingCount={room.lobby.waiting.length}
        onJoin={() => void room.join()}
        onLeave={room.leave}
        onToggleMuted={() => void toggles.onToggleMuted()}
        onToggleVideo={() => void toggles.onToggleVideo()}
        onToggleScreenShare={room.toggleScreenShare}
        onOpenDevices={() => room.setDevicesOpen(true)}
        onTogglePanel={room.togglePanel}
      />
      <CallDevicesDialog
        open={room.devicesOpen}
        onOpenChange={room.setDevicesOpen}
        onRefresh={() => void devices.refreshDevices()}
        fields={[
          {
            label: 'Microphone',
            value: devices.selectedAudioInputDeviceId,
            devices: devices.audioInputDevices,
            onChange: (value) => void devices.onSelectAudioInput(value),
          },
          {
            label: 'Speaker',
            value: devices.selectedAudioOutputDeviceId,
            devices: devices.audioOutputDevices,
            onChange: (value) => void devices.onSelectAudioOutput(value),
          },
          {
            label: 'Camera',
            value: devices.selectedVideoInputDeviceId,
            devices: devices.videoInputDevices,
            onChange: (value) => void devices.onSelectVideoInput(value),
          },
        ]}
      />
      <CallScreenPickerDialog
        open={room.pickerOpen}
        onOpenChange={room.setPickerOpen}
        onPick={(surface) => void toggles.startScreenShare(surface)}
      />
    </div>
  );
}
