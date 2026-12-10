import { memo, useState } from 'react';
import { CommunicationSidebarPanel } from '@/features/communication/components/communication-sidebar';
import { HelpSidebarPanel } from '@/features/help/user-manual/components/help-sidebar';
import { cn } from '@/lib/utils';
import type { CommunicationTab, ShellNavGroup } from '../../types';
import { CommunicationPanelHeader } from './communication-panel-header';
import { NavTree } from './nav-tree';

type ModulePanelProps = { group: ShellNavGroup; id: string; className?: string };

/** Menu of the selected rail group, or the chat or help panel. */
export const ModulePanel = memo(function ModulePanel({ group, id, className }: ModulePanelProps) {
  const [communicationTab, setCommunicationTab] = useState<CommunicationTab>('chats');
  const isCustom = group.isCommunication || group.isHelp;

  return (
    <aside
      id={id}
      aria-label={`${group.title} navigation`}
      className={cn('bg-sidebar flex min-h-0 min-w-0 flex-col', className)}
    >
      <div className="border-surface-border flex min-h-12 shrink-0 items-center border-b px-3.5 py-3">
        {group.isCommunication ? (
          <div className="w-full">
            <CommunicationPanelHeader
              title={group.title}
              tab={communicationTab}
              onTabChange={setCommunicationTab}
            />
          </div>
        ) : group.isHelp ? (
          <div>
            <h2 className="truncate text-sm font-semibold">Help Center</h2>
            <p className="text-muted-foreground text-xs">Table of contents</p>
          </div>
        ) : (
          <h2 className="truncate text-sm font-semibold">{group.title}</h2>
        )}
      </div>
      <div
        className={cn(
          'min-h-0 flex-1',
          isCustom ? 'overflow-hidden' : 'overflow-y-auto px-2.5 py-3',
        )}
      >
        {group.isCommunication ? (
          <CommunicationSidebarPanel key={communicationTab} activeTab={communicationTab} />
        ) : group.isHelp ? (
          <HelpSidebarPanel />
        ) : (
          <NavTree key={group.id} items={group.menu} />
        )}
      </div>
    </aside>
  );
});
