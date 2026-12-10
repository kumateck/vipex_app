import type { CSSProperties, ReactNode } from 'react';
import { SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { ScreenTimeoutGuard } from '@/features/auth/components/screen-timeout-guard';
import { cn } from '@/lib/utils';
import { useActiveNavGroup } from '../../hooks/use-active-nav-group';
import { useNavigationGroups } from '../../hooks/use-navigation-groups';
import { ContentScroller } from '../content-scroller';
import { IconRail } from './icon-rail';
import { MobileNavigation } from './mobile-navigation';
import { ModulePanel } from './module-panel';
import { WorkspaceHeader } from './workspace-header';

const PANEL_ID = 'workspace-module-navigation';
const PROVIDER_STYLE = { '--sidebar-width': '18.5rem' } as CSSProperties;

function WorkspaceFrame({ children }: { children: ReactNode }) {
  const { isMobile, open } = useSidebar();
  const { groups, flags } = useNavigationGroups();
  const { activeGroup, selectGroup } = useActiveNavGroup(groups, flags);
  const panelOpen = !isMobile && open && activeGroup !== null;

  return (
    <>
      <ScreenTimeoutGuard />
      <WorkspaceHeader title={activeGroup?.title ?? 'Workspace'} panelId={PANEL_ID} />
      <div className="bg-sidebar flex min-h-0 flex-1 pb-2 pr-2 max-md:pl-2">
        {isMobile ? null : (
          <IconRail groups={groups} activeGroupId={activeGroup?.id} onSelect={selectGroup} />
        )}
        {panelOpen ? (
          <ModulePanel
            group={activeGroup}
            id={PANEL_ID}
            className="border-surface-border w-(--sidebar-width) shrink-0 rounded-l-xl border"
          />
        ) : null}
        <ContentScroller
          className={cn(
            'bg-canvas border-surface-border border',
            panelOpen ? 'rounded-r-xl border-l-0' : 'rounded-xl',
          )}
        >
          {children}
        </ContentScroller>
      </div>
      {isMobile ? (
        <MobileNavigation
          groups={groups}
          activeGroup={activeGroup}
          panelId={PANEL_ID}
          onSelect={selectGroup}
        />
      ) : null}
    </>
  );
}

/**
 * Workspace shell (ORYX layout): full-width header, icon rail, module panel and a
 * framed, independently scrolling content area. Panel open state, the Ctrl/Cmd+B
 * shortcut and the mobile sheet come from the shared SidebarProvider.
 */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider style={PROVIDER_STYLE} className="bg-sidebar h-svh flex-col overflow-hidden">
      <WorkspaceFrame>{children}</WorkspaceFrame>
    </SidebarProvider>
  );
}
