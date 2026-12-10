import type { LucideIconProps } from '@/components/ui/icon';
import { routeContainsPath } from '@/components/sidebar/sidebar-permissions';
import type { Route } from '@/shared/navigation';
import { COMMUNICATION_GROUP_ID, HELP_GROUP_ID, type ShellNavGroup } from '../types';

const GROUP_ICONS: Record<string, LucideIconProps> = {
  Workspace: 'LayoutGrid',
  Operations: 'Package',
  'Fleet Transport': 'Truck',
  Commercial: 'Megaphone',
  Finance: 'Wallet',
  'Supply Chain': 'Boxes',
  'Human Capital': 'UsersRound',
  Technology: 'Cpu',
  Governance: 'ShieldCheck',
  Insights: 'ChartBar',
};

export type NavGroupFlags = { hasCommunicationMenu: boolean; hasHelpMenu: boolean };

/** Whether the permitted Workspace group offers chat and the help centre. */
export function getNavGroupFlags(routes: Route[]): NavGroupFlags {
  const workspace = routes.find((group) => group.title === 'Workspace');
  return {
    hasCommunicationMenu: Boolean(
      workspace?.menu.some((item) => item.title === COMMUNICATION_GROUP_ID),
    ),
    hasHelpMenu: Boolean(workspace?.menu.some((item) => item.title === HELP_GROUP_ID)),
  };
}

/**
 * Turns permission-filtered routes into rail groups. Chat and Help move out of
 * Workspace into rail entries of their own, which show a custom panel.
 */
export function buildNavGroups(routes: Route[], flags: NavGroupFlags): ShellNavGroup[] {
  return routes.flatMap((group) => {
    const base: ShellNavGroup = {
      id: group.title,
      title: group.title,
      menu: group.menu,
      iconName: GROUP_ICONS[group.title] ?? 'LayoutGrid',
    };
    if (group.title !== 'Workspace') return [base];

    const result: ShellNavGroup[] = [
      {
        ...base,
        menu: group.menu.filter(
          (item) => item.title !== COMMUNICATION_GROUP_ID && item.title !== HELP_GROUP_ID,
        ),
      },
    ];
    if (flags.hasCommunicationMenu) {
      result.push({
        id: COMMUNICATION_GROUP_ID,
        title: 'Chats',
        menu: [],
        iconName: 'MessageSquare',
        isCommunication: true,
      });
    }
    if (flags.hasHelpMenu) {
      result.push({
        id: HELP_GROUP_ID,
        title: 'Help',
        menu: [],
        iconName: 'CircleQuestionMark',
        isHelp: true,
      });
    }
    return result;
  });
}

/** Keeps the current group if it still exists, otherwise picks the group that holds the page. */
export function resolveActiveGroupId(
  groups: ShellNavGroup[],
  currentId: string,
  pathname: string,
  flags: NavGroupFlags,
): string {
  if (!groups.length) return '';
  if (currentId && groups.some((group) => group.id === currentId)) return currentId;
  if (flags.hasCommunicationMenu && pathname.startsWith('/communication/')) {
    return COMMUNICATION_GROUP_ID;
  }
  if (flags.hasHelpMenu && pathname.startsWith('/help')) return HELP_GROUP_ID;
  const match = groups.find((group) =>
    group.menu.some((item) => routeContainsPath(item, pathname)),
  );
  return match?.id ?? groups[0]!.id;
}

/** Whether a rail group holds the page, so the panel can stay on it while navigating. */
export function groupHoldsPath(group: ShellNavGroup | undefined, pathname: string): boolean {
  if (!group) return false;
  if (group.isCommunication) return pathname.startsWith('/communication/');
  if (group.isHelp) return pathname.startsWith('/help');
  return group.menu.some((item) => routeContainsPath(item, pathname));
}
