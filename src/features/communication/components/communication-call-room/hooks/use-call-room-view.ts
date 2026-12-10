import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { toast } from 'sonner';
import { deriveCallPhase, isTerminalCall } from '../../../call-workspace';
import type { useCommunicationCallRoomData } from './use-communication-call-room-data';
import type { useCommunicationCallRoomMedia } from './use-communication-call-room-media';

type Data = ReturnType<typeof useCommunicationCallRoomData>;
type Media = ReturnType<typeof useCommunicationCallRoomMedia>;

/** Room-level behaviour: phase, auto-join, hang up, remote end, Escape and panels. */
export function useCallRoomView(input: {
  data: Data;
  media: Media;
  currentUserId: string;
  autoJoin?: boolean;
  withVideo?: boolean;
  minimized: boolean;
  onMinimize: (value: boolean) => void;
  onClose: () => void;
}) {
  const { data, media, currentUserId, onClose } = input;
  const call = data.call;
  const [panel, setPanel] = useState<'people' | 'chat' | null>(null);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [focusedTrackKey, setFocusedTrackKey] = useState<string | null>(null);
  const leavingRef = useRef(false);

  const phase = deriveCallPhase({
    call,
    loading: data.isLoadingCall,
    currentUserId,
    mediaConnected: media.isMediaConnected,
    mediaConnecting: media.isMediaConnecting,
    failed: Boolean(media.mediaError),
  });

  const startedRef = useRef(false);
  const readyToJoin = Boolean(call && ['ringing', 'pending', 'active'].includes(call.status));
  const performAutoJoin = useEffectEvent(() => void media.onJoin());
  useEffect(() => {
    if (!input.autoJoin || !readyToJoin || startedRef.current) return;
    startedRef.current = true;
    performAutoJoin();
  }, [input.autoJoin, readyToJoin]);

  // Answer with video: turn the camera on once, after media connects.
  const videoStartedRef = useRef(false);
  const startVideo = useEffectEvent(() => void media.onToggleVideo());
  useEffect(() => {
    if (!input.withVideo || !media.isMediaConnected || videoStartedRef.current) return;
    videoStartedRef.current = true;
    startVideo();
  }, [input.withVideo, media.isMediaConnected]);

  // The other side hung up, declined or the offer expired: release media and say so.
  const terminal = isTerminalCall(call);
  const stopTerminalMedia = useEffectEvent(() => {
    media.onLeave();
    if (!leavingRef.current) toast.info(call?.declinedAt ? 'Call declined' : 'Call ended');
    onClose();
  });
  useEffect(() => {
    if (terminal) stopTerminalMedia();
  }, [terminal]);

  const leave = () => {
    leavingRef.current = true;
    if (call && !call.channelId) {
      const type = data.threadTypeById.get(call.threadId ?? '');
      if (
        type === 'direct' ||
        (call.status === 'ringing' && call.initiatorUserId === currentUserId)
      )
        void data.onChangeStatus(call.status === 'active' ? 'ended' : 'cancelled');
    }
    media.onLeave();
    onClose();
  };

  // Escape minimizes; it never hangs up. Open dialogs handle their own Escape first.
  const dialogOpen = devicesOpen || pickerOpen;
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || dialogOpen) return;
    if (document.fullscreenElement) return;
    if (focusedTrackKey) return setFocusedTrackKey(null);
    input.onMinimize(true);
  });
  useEffect(() => {
    if (input.minimized) return;
    const handler = (event: KeyboardEvent) => onEscape(event);
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [input.minimized]);

  const togglePanel = (next: 'people' | 'chat') => {
    const value = panel === next ? null : next;
    setPanel(value);
    data.setCallChatPanelOpen(value === 'chat');
  };

  const toggleScreenShare = () => {
    if (media.isScreenSharing) void media.stopScreenShare();
    else setPickerOpen(true);
  };

  const retryPermission = () => {
    const device = media.permission?.device;
    if (device === 'camera') void media.onToggleVideo();
    else if (device === 'screen') setPickerOpen(true);
    else if (media.isMediaConnected) void media.onToggleMuted();
    else void media.onJoin();
  };

  return {
    phase,
    panel,
    togglePanel,
    devicesOpen,
    setDevicesOpen,
    pickerOpen,
    setPickerOpen,
    focusedTrackKey,
    setFocusedTrackKey,
    leave,
    toggleScreenShare,
    retryPermission,
  };
}
