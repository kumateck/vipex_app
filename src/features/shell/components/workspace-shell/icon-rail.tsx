import { memo } from 'react';
import { Icon } from '@/components/ui/icon';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { ShellNavGroup } from '../../types';

type IconRailProps = {
  groups: ShellNavGroup[];
  activeGroupId: string | undefined;
  onSelect: (group: ShellNavGroup) => void;
};

/** Vertical list of navigation groups. Selecting one opens its menu in the panel. */
export const IconRail = memo(function IconRail({ groups, activeGroupId, onSelect }: IconRailProps) {
  return (
    <nav
      aria-label="Modules"
      className="bg-rail flex w-14 shrink-0 flex-col items-center gap-2 overflow-y-auto px-2.5 py-3 [scrollbar-width:none]"
    >
      {groups.map((group) => {
        const isActive = group.id === activeGroupId;
        return (
          <Tooltip key={group.id}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={group.title}
                aria-pressed={isActive}
                onClick={() => onSelect(group)}
                className={cn(
                  'text-muted-foreground hover:bg-selected hover:text-foreground grid size-9 shrink-0 place-items-center rounded-md transition-colors',
                  isActive && 'bg-selected text-foreground',
                )}
              >
                <Icon name={group.iconName} className="size-[1.125rem]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={6}>
              {group.title}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
});
