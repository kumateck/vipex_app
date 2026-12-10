import type { LucideIconProps } from '@/components/ui';
import type { PermissionKey } from '@/shared/permissions/constants';

/** A nested navigation entry below a top-level menu item. */
export interface SubItem {
  id?: string;
  title: string;
  url?: string;
  icon?: LucideIconProps;
  permissionKey?: PermissionKey;
  hiddenInSidebar?: boolean;
  children?: SubItem[];
}

/** A top-level entry in a navigation group. */
export interface MenuItem {
  id?: string;
  title: string;
  url?: string;
  icon: LucideIconProps;
  isActive?: boolean;
  permissionKey?: PermissionKey;
  hiddenInSidebar?: boolean;
  items?: SubItem[];
}

/** A navigation group (a rail entry), for example Operations or Finance. */
export interface Route {
  title: string;
  menu: MenuItem[];
}
