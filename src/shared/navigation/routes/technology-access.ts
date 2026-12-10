import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const TECHNOLOGY_ACCESS_ROUTES: Route = {
  title: 'Technology',
  menu: [
    {
      title: 'User Administration',
      icon: 'UserCog',
      items: [
        {
          title: 'All Users',
          url: '/users',
          permissionKey: PermissionKeys.CanReadUsers,
        },
        {
          title: 'Add User',
          url: '/users/create',
          permissionKey: PermissionKeys.CanCreateUsers,
        },
        {
          title: 'Active Users',
          url: '/users/active',
          permissionKey: PermissionKeys.CanReadActiveUsers,
        },
        {
          title: 'Inactive Users',
          url: '/users/inactive',
          permissionKey: PermissionKeys.CanReadInactiveUsers,
        },
        {
          title: 'User Invites',
          url: '/users/invites',
          permissionKey: PermissionKeys.CanResendSetupInvite,
        },
        {
          title: 'Set User Password',
          url: '/users/password-management',
          permissionKey: PermissionKeys.CanSetUserPassword,
        },
      ],
    },
    {
      title: 'Role & Permission Governance',
      icon: 'Shield',
      items: [
        {
          title: 'Manage Roles',
          url: '/roles',
          permissionKey: PermissionKeys.CanReadRoles,
        },
        {
          title: 'Permissions',
          url: '/permissions',
          permissionKey: PermissionKeys.CanReadPermissions,
        },
      ],
    },
    {
      title: 'IT Support Desk',
      icon: 'Wrench',
      items: [
        {
          title: 'Tickets',
          url: '/it-support/tickets',
          permissionKey: PermissionKeys.CanReadItSupportTickets,
        },
        {
          title: 'Create Ticket',
          url: '/it-support/tickets/new',
          permissionKey: PermissionKeys.CanCreateItSupportTickets,
        },
      ],
    },
  ],
};
