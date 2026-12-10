import type { LucideIconProps } from '@/components/ui/icon';
import type { MenuItem } from '@/shared/navigation';

/** One rail entry and the menu shown in the panel when it is selected. */
export type ShellNavGroup = {
  id: string;
  title: string;
  menu: MenuItem[];
  iconName: LucideIconProps;
  isCommunication?: boolean;
  isHelp?: boolean;
};

export type CommunicationTab = 'chats' | 'groups' | 'colleagues' | 'requests';

export const COMMUNICATION_GROUP_ID = 'Internal Communication';
export const HELP_GROUP_ID = 'Help Center';
