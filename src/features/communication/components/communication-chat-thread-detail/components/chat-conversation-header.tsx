import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckSquare,
  Info,
  Phone,
  Pin,
  Search,
  Star,
  User,
  UserCog,
  Users,
  Video,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type ConversationHeaderInfo = {
  title: string;
  initials: string;
  subtitle: string;
  isGroupLike: boolean;
  presence: 'online' | 'away' | 'busy' | 'offline' | null;
};

type ChatConversationHeaderProps = {
  info: ConversationHeaderInfo;
  isConnected: boolean;
  isSearching: boolean;
  search: string;
  selectionActive: boolean;
  onSearchChange: (value: string) => void;
  onToggleSearch: () => void;
  onToggleSelection: () => void;
  onShowPinned: () => void;
  onShowStarred: () => void;
  onAudioCall?: () => void;
  onVideoCall?: () => void;
  onInfo?: () => void;
  /** Private text channels: add or remove members. */
  onManageMembers?: () => void;
};

const PRESENCE_DOT = {
  online: 'bg-status-success-solid',
  away: 'bg-status-warning',
  busy: 'bg-status-danger',
  offline: 'bg-muted-foreground/50',
} as const;

function HeaderAction({
  label,
  onClick,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn(pressed && 'bg-muted text-foreground')}
    >
      {children}
    </Button>
  );
}

/** Dodo conversation header: identity on the left, call and transcript tools on the right. */
export function ChatConversationHeader(props: ChatConversationHeaderProps) {
  const { info, isConnected, isSearching, search } = props;
  const SubtitleIcon = info.isGroupLike ? Users : User;
  return (
    <header className="bg-chat-panel border-chat-divider shrink-0 border-b">
      <div className="flex min-h-16 items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/communication/chat"
            aria-label="Back to chats"
            className="text-muted-foreground hover:text-foreground -ml-1 shrink-0 rounded-md p-1 md:hidden"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Link>
          <span className="relative shrink-0">
            <Avatar className="size-10">
              <AvatarFallback className="bg-primary/12 text-primary text-sm font-semibold">
                {info.initials}
              </AvatarFallback>
            </Avatar>
            {info.presence ? (
              <span
                aria-hidden="true"
                className={cn(
                  'border-chat-panel absolute right-0 bottom-0 size-3 rounded-full border-2',
                  PRESENCE_DOT[info.presence],
                )}
              />
            ) : null}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">{info.title}</h1>
            <p className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
              <SubtitleIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{isConnected ? info.subtitle : 'Reconnecting…'}</span>
            </p>
          </div>
        </div>
        <div
          className="flex shrink-0 items-center gap-0.5"
          role="toolbar"
          aria-label="Conversation tools"
        >
          {props.onAudioCall ? (
            <HeaderAction label="Start audio call" onClick={props.onAudioCall}>
              <Phone className="size-4" aria-hidden="true" />
            </HeaderAction>
          ) : null}
          {props.onVideoCall ? (
            <HeaderAction label="Start video call" onClick={props.onVideoCall}>
              <Video className="size-4" aria-hidden="true" />
            </HeaderAction>
          ) : null}
          <span className="hidden items-center gap-0.5 sm:flex">
            <HeaderAction label="Pinned messages" onClick={props.onShowPinned}>
              <Pin className="size-4" aria-hidden="true" />
            </HeaderAction>
            <HeaderAction label="Starred messages" onClick={props.onShowStarred}>
              <Star className="size-4" aria-hidden="true" />
            </HeaderAction>
            <HeaderAction
              label="Select messages"
              onClick={props.onToggleSelection}
              pressed={props.selectionActive}
            >
              <CheckSquare className="size-4" aria-hidden="true" />
            </HeaderAction>
          </span>
          <HeaderAction
            label="Search messages"
            onClick={props.onToggleSearch}
            pressed={isSearching}
          >
            <Search className="size-4" aria-hidden="true" />
          </HeaderAction>
          {props.onManageMembers ? (
            <HeaderAction label="Manage members" onClick={props.onManageMembers}>
              <UserCog className="size-4" aria-hidden="true" />
            </HeaderAction>
          ) : null}
          {props.onInfo ? (
            <HeaderAction label="Conversation info" onClick={props.onInfo}>
              <Info className="size-4" aria-hidden="true" />
            </HeaderAction>
          ) : null}
        </div>
      </div>
      {isSearching ? (
        <div className="px-3 pb-3 sm:px-5">
          <Input
            type="search"
            autoFocus
            value={search}
            onChange={(event) => props.onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') props.onToggleSearch();
            }}
            aria-label="Search loaded messages"
            placeholder="Search loaded messages"
            className="max-w-md"
          />
        </div>
      ) : null}
    </header>
  );
}
