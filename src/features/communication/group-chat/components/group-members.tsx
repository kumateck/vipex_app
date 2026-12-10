import { MoreHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { GroupChange, GroupDetails } from '../../api/communication-groups.api';

export function GroupMembers({
  group,
  busy,
  onChange,
}: {
  group: GroupDetails;
  busy: boolean;
  onChange: (change: GroupChange) => void;
}) {
  const owner = group.role === 'owner';
  const admin = group.role === 'admin';
  return (
    <ul className="divide-border divide-y">
      {group.members.map((member) => {
        const canRemove = member.role !== 'owner' && (owner || (admin && member.role !== 'admin'));
        return (
          <li key={member.id} className="flex items-center gap-2 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{member.name}</span>
              <span className="text-muted-foreground block truncate text-xs">
                {[member.branchName, member.locationName].filter(Boolean).join(' · ')}
              </span>
            </span>
            {member.role === 'owner' || member.role === 'admin' ? (
              <Badge variant="secondary">{member.role === 'owner' ? 'Owner' : 'Admin'}</Badge>
            ) : null}
            {canRemove ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Actions for ${member.name}`}
                    disabled={busy}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {owner ? (
                    <DropdownMenuItem
                      onSelect={() =>
                        onChange({
                          type: 'role',
                          userId: member.id,
                          admin: member.role !== 'admin',
                        })
                      }
                    >
                      {member.role === 'admin' ? 'Remove admin' : 'Make admin'}
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => onChange({ type: 'remove', userId: member.id })}
                  >
                    Remove from group
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
