import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { History, MessageCircle, Phone, Plus, Search, User, UserPlus, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCommunicationModules } from '../../../hooks/use-communication-modules';
import { useWorkplaceDirectoryCounts } from '../hooks/use-workplace-directory-counts';
import type { WorkplaceTab } from '../types/communication-sidebar.types';
import { WORKPLACE_SEARCH_ID } from '../types/communication-sidebar.types';
import { WorkplacePresenceMenu } from './workplace-presence-menu';

type Segment = { value: WorkplaceTab; label: string; icon: ComponentType<{ className?: string }> };

const SEGMENTS: Segment[] = [
  { value: 'chats', label: 'Chats', icon: MessageCircle },
  { value: 'colleagues', label: 'Colleagues', icon: User },
  { value: 'groups', label: 'Groups', icon: Users },
  { value: 'requests', label: 'Requests', icon: UserPlus },
];

const SEGMENT_CLASS =
  'focus-visible:ring-ring flex h-9 min-w-0 items-center gap-2 rounded-md px-2.5 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2';
const TOOL_CLASS =
  'focus-visible:ring-ring text-muted-foreground hover:text-foreground flex min-w-0 flex-col items-center gap-1 rounded-md py-1 text-[11px] focus-visible:outline-none focus-visible:ring-2';
const TOOL_ICON = 'bg-muted flex size-8 items-center justify-center rounded-md';

function CountChip({
  icon: Icon,
  count,
  label,
}: {
  icon: Segment['icon'];
  count: number;
  label: string;
}) {
  if (!count) return null;
  return (
    <span
      className="bg-primary/12 text-primary inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-semibold"
      aria-label={`${count} ${label}`}
    >
      <Icon className="size-3.5" />
      {count}
    </span>
  );
}

type WorkplaceDirectoryHeaderProps = {
  tab: WorkplaceTab;
  onTabChange: (tab: WorkplaceTab) => void;
};

/** Dodo "Workplace" directory header: unread chips, my status, audience segments and tools. */
export function WorkplaceDirectoryHeader({ tab, onTabChange }: WorkplaceDirectoryHeaderProps) {
  const { calls } = useCommunicationModules();
  const counts = useWorkplaceDirectoryCounts();
  const badgeFor: Partial<Record<WorkplaceTab, number>> = {
    chats: counts.chats,
    groups: counts.groups,
    requests: counts.requests,
  };
  const focusSearch = () => {
    if (tab === 'requests') onTabChange('colleagues');
    requestAnimationFrame(() => document.getElementById(WORKPLACE_SEARCH_ID)?.focus());
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate text-xl font-bold tracking-tight">Workplace</h2>
        <div className="flex items-center gap-1">
          <CountChip icon={MessageCircle} count={counts.chats} label="unread chat messages" />
          <CountChip icon={Users} count={counts.groups} label="unread group messages" />
          <WorkplacePresenceMenu />
        </div>
      </div>

      <nav aria-label="Conversations" className="grid grid-cols-2 gap-1.5">
        {SEGMENTS.map(({ value, label, icon: Icon }) => {
          const active = tab === value;
          const badge = badgeFor[value] ?? 0;
          return (
            <button
              key={value}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onTabChange(value)}
              className={cn(
                SEGMENT_CLASS,
                active
                  ? 'bg-primary/12 text-primary shadow-[inset_3px_0_0_var(--primary)]'
                  : 'bg-muted/70 hover:bg-muted text-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-left">{label}</span>
              {badge ? (
                <span className="text-primary text-xs font-semibold" aria-label={`${badge} new`}>
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}
        {calls ? (
          <Link
            to="/communication/calls"
            className={cn(SEGMENT_CLASS, 'bg-muted/70 hover:bg-muted')}
          >
            <History className="size-4 shrink-0" />
            <span className="truncate">Call history</span>
          </Link>
        ) : null}
      </nav>

      <div role="toolbar" aria-label="Workplace tools" className="grid grid-cols-4 gap-1">
        <button type="button" className={TOOL_CLASS} onClick={focusSearch}>
          <span className={TOOL_ICON}>
            <Search className="size-4" />
          </span>
          Find
        </button>
        <button type="button" className={TOOL_CLASS} onClick={() => onTabChange('requests')}>
          <span className={TOOL_ICON}>
            <UserPlus className="size-4" />
          </span>
          Requests
        </button>
        {calls ? (
          <Link to="/communication/calls" className={TOOL_CLASS}>
            <span className={TOOL_ICON}>
              <Phone className="size-4" />
            </span>
            Call
          </Link>
        ) : null}
        <Link to="/communication/chat/create?target=group" className={TOOL_CLASS}>
          <span className={cn(TOOL_ICON, 'bg-primary/12 text-primary')}>
            <Plus className="size-4" />
          </span>
          Group
        </Link>
      </div>
    </div>
  );
}
