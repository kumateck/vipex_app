import type { ReactNode } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  Phone,
  PhoneOff,
  Settings2,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type Props = {
  canJoin: boolean;
  isMediaConnected: boolean;
  isMediaConnecting: boolean;
  busy: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing: boolean;
  screenShareAvailable: boolean;
  panel: 'people' | 'chat' | null;
  unseenChat: number;
  onJoin: () => void;
  onLeave: () => void;
  onToggleMuted: () => void;
  onToggleVideo: () => void;
  onToggleScreenShare: () => void;
  onOpenDevices: () => void;
  onTogglePanel: (panel: 'people' | 'chat') => void;
  /** Hides the call chat button (meetings have no call chat). Defaults to shown. */
  showChat?: boolean;
  /** People waiting to be let in, shown on the People button. */
  waitingCount?: number;
};

/** Round call controls: mic, camera, screen, devices, people, chat and hang up. */
export function CommunicationCallRoomControls(props: Props) {
  const live = props.isMediaConnected;
  return (
    <div
      role="toolbar"
      aria-label="Call controls"
      className="bg-chat-panel border-chat-divider flex shrink-0 flex-wrap items-center justify-center gap-2 border-t px-3 py-3 sm:gap-3"
    >
      {!live ? (
        <Control
          label={props.isMediaConnecting ? 'Connecting…' : 'Join call'}
          disabled={!props.canJoin || props.isMediaConnecting}
          className="bg-status-success-solid text-status-on-solid hover:bg-status-success-solid/90"
          onClick={props.onJoin}
        >
          <Phone />
        </Control>
      ) : null}
      <Control
        label={props.isMuted ? 'Unmute microphone' : 'Mute microphone'}
        pressed={props.isMuted}
        disabled={!live || props.busy}
        onClick={props.onToggleMuted}
      >
        {props.isMuted ? <MicOff /> : <Mic />}
      </Control>
      <Control
        label={props.isVideoOff ? 'Turn camera on' : 'Turn camera off'}
        pressed={!props.isVideoOff}
        disabled={!live || props.busy}
        onClick={props.onToggleVideo}
      >
        {props.isVideoOff ? <VideoOff /> : <Video />}
      </Control>
      <Control
        label={
          !props.screenShareAvailable
            ? 'Screen sharing is not available here'
            : props.isScreenSharing
              ? 'Stop sharing screen'
              : 'Share screen'
        }
        pressed={props.isScreenSharing}
        disabled={!live || props.busy || !props.screenShareAvailable}
        onClick={props.onToggleScreenShare}
      >
        {props.isScreenSharing ? <MonitorOff /> : <MonitorUp />}
      </Control>
      <Control label="Call devices" onClick={props.onOpenDevices}>
        <Settings2 />
      </Control>
      <Control
        label={props.waitingCount ? `People, ${props.waitingCount} waiting` : 'People'}
        pressed={props.panel === 'people'}
        onClick={() => props.onTogglePanel('people')}
        badge={props.waitingCount}
      >
        <Users />
      </Control>
      {props.showChat === false ? null : (
        <Control
          label={props.unseenChat ? `Call chat, ${props.unseenChat} new` : 'Call chat'}
          pressed={props.panel === 'chat'}
          onClick={() => props.onTogglePanel('chat')}
          badge={props.unseenChat}
        >
          <MessageSquare />
        </Control>
      )}
      <Control
        label="Hang up"
        className="bg-status-danger-solid text-status-on-solid hover:bg-status-danger-solid/90 w-16"
        onClick={props.onLeave}
      >
        <PhoneOff />
      </Control>
    </div>
  );
}

function Control({
  label,
  pressed,
  disabled,
  className,
  badge,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  className?: string;
  badge?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon-lg"
          variant={pressed ? 'secondary' : 'outline'}
          aria-label={label}
          aria-pressed={pressed}
          disabled={disabled}
          className={cn('relative size-12 rounded-full [&_svg]:size-5', className)}
          onClick={onClick}
        >
          {children}
          {badge ? (
            <span
              aria-hidden="true"
              className="bg-unread-badge text-unread-badge-foreground absolute -top-1 -right-1 min-w-5 rounded-full px-1 text-[0.6875rem] leading-5"
            >
              {badge > 9 ? '9+' : badge}
            </span>
          ) : null}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
