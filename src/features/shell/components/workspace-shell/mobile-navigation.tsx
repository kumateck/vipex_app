import { memo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useSidebar } from '@/components/ui/sidebar';
import type { ShellNavGroup } from '../../types';
import { IconRail } from './icon-rail';
import { ModulePanel } from './module-panel';

type MobileNavigationProps = {
  groups: ShellNavGroup[];
  activeGroup: ShellNavGroup | null;
  panelId: string;
  onSelect: (group: ShellNavGroup) => void;
};

/** Below the md breakpoint the rail and panel open together in a sheet. */
export const MobileNavigation = memo(function MobileNavigation({
  groups,
  activeGroup,
  panelId,
  onSelect,
}: MobileNavigationProps) {
  const { openMobile, setOpenMobile } = useSidebar();
  const { pathname } = useLocation();

  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
      <SheetContent
        side="left"
        className="bg-rail flex w-[min(22rem,92vw)] flex-row gap-0 p-0 sm:max-w-none"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Choose a module and page.</SheetDescription>
        </SheetHeader>
        <IconRail groups={groups} activeGroupId={activeGroup?.id} onSelect={onSelect} />
        {activeGroup ? (
          <ModulePanel
            group={activeGroup}
            id={panelId}
            className="flex-1 border-l border-surface-border"
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
});
