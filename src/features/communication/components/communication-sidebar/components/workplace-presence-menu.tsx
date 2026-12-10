import { memo } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PRESENCE_STATUSES, useMyPresence, type MyPresenceStatus } from '../hooks/use-my-presence';

const STATUS_LABEL: Record<MyPresenceStatus, string> = {
  online: 'Online',
  away: 'Away',
  busy: 'Busy',
  offline: 'Appear offline',
};

const STATUS_DOT: Record<MyPresenceStatus, string> = {
  online: 'bg-status-success-solid',
  away: 'bg-status-warning-solid',
  busy: 'bg-status-danger-solid',
  offline: 'bg-muted-foreground/50',
};

function StatusDot({ status }: { status: MyPresenceStatus }) {
  return (
    <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', STATUS_DOT[status])} />
  );
}

/** "My status" menu in the Workplace header: sets the presence colleagues see. */
export const WorkplacePresenceMenu = memo(function WorkplacePresenceMenu() {
  const { status, changeStatus, isSaving } = useMyPresence();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={isSaving}
        aria-label={`My status: ${STATUS_LABEL[status]}. Change status`}
        className="focus-visible:ring-ring hover:bg-muted text-muted-foreground hover:text-foreground inline-flex h-7 items-center gap-1.5 rounded-full border px-2 text-xs font-medium focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
      >
        <StatusDot status={status} />
        <span className="max-w-24 truncate">{STATUS_LABEL[status]}</span>
        <ChevronDown className="size-3.5" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>My status</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={status} onValueChange={(value) => void changeStatus(value)}>
          {PRESENCE_STATUSES.map((value) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <StatusDot status={value} />
              {STATUS_LABEL[value]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
