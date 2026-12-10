'use client';

import * as React from 'react';
import { Icon } from '@/components/ui/icon';
import { Sidebar, SidebarContent, SidebarHeader, SidebarRail } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import appLogo from '@/assets/logo.png';
import { CommunicationSidebarPanel } from '@/features/communication/components/communication-sidebar';
import { HelpSidebarPanel } from '@/features/help/user-manual/components/help-sidebar';
import {
  CommunicationPanelHeader,
  useActiveNavGroup,
  useNavigationGroups,
  type CommunicationTab,
} from '@/features/shell';
import { cn } from '@/lib/utils';
import { UserProfile } from '../user-profile';
import { NavMain } from './menu';

/** Classic navigation: icon rail and menu panel inside the shadcn sidebar. */
export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { groups: iconGroups, flags } = useNavigationGroups();
  const { activeGroup, selectGroup } = useActiveNavGroup(iconGroups, flags);
  const [communicationTab, setCommunicationTab] = React.useState<CommunicationTab>('chats');

  return (
    <Sidebar
      collapsible="icon"
      style={
        {
          '--sidebar-width': 'calc(20rem + 3rem)',
          '--sidebar-width-icon': '3rem',
        } as React.CSSProperties
      }
      {...props}
    >
      <div className="flex h-full">
        <aside className="bg-sidebar/30 border-sidebar-border flex w-[--sidebar-width-icon] shrink-0 flex-col border-r py-2">
          <div className="px-1.5">
            <div className="flex h-9 w-full items-center justify-center rounded-md bg-black/20 p-1">
              <img src={appLogo} alt="VipEx logo" className="h-6 w-6 rounded-sm object-contain" />
            </div>
          </div>

          <div className="flex min-h-0 w-full flex-1 flex-col justify-start gap-2 py-2">
            {iconGroups.map((group) => {
              const isActive = activeGroup?.id === group.id;
              return (
                <div key={group.id} className="px-1.5">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        title={group.title}
                        onClick={() => selectGroup(group)}
                        className={cn(
                          'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex h-9 w-full items-center justify-center rounded-md transition-colors',
                          isActive && 'bg-primary text-primary-foreground',
                        )}
                        aria-label={group.title}
                      >
                        <Icon name={group.iconName} className="h-5 w-5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right" align="center">
                      {group.title}
                    </TooltipContent>
                  </Tooltip>
                </div>
              );
            })}
          </div>

          <div className="px-1.5 pt-1">
            <UserProfile
              variant="icon"
              className="h-9 w-full rounded-md border-0 bg-transparent p-0"
            />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <SidebarHeader className="border-b border-sidebar-border px-3 py-2">
            {activeGroup?.isCommunication ? (
              <CommunicationPanelHeader
                title={activeGroup.title}
                tab={communicationTab}
                onTabChange={setCommunicationTab}
              />
            ) : activeGroup?.isHelp ? (
              <div>
                <h2 className="truncate text-sm font-semibold">Help Center</h2>
                <p className="text-xs text-muted-foreground">Table of contents</p>
              </div>
            ) : (
              <h2 className="truncate text-sm font-semibold">
                {activeGroup?.title ?? 'Navigation'}
              </h2>
            )}
          </SidebarHeader>
          <SidebarContent
            className={cn(
              'min-w-0',
              (activeGroup?.isCommunication || activeGroup?.isHelp) && 'overflow-hidden',
            )}
          >
            {activeGroup?.isCommunication ? (
              <CommunicationSidebarPanel key={communicationTab} activeTab={communicationTab} />
            ) : activeGroup?.isHelp ? (
              <HelpSidebarPanel />
            ) : activeGroup ? (
              <NavMain title={activeGroup.title} items={activeGroup.menu} />
            ) : null}
          </SidebarContent>
        </div>
      </div>
      <SidebarRail />
    </Sidebar>
  );
}
