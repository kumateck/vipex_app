import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const COMMERCIAL_ENGAGEMENT_ROUTES: Route = {
  title: 'Commercial',
  menu: [
    {
      title: 'Notification Orchestration',
      icon: 'BellRing',
      items: [
        {
          title: 'Providers List',
          url: '/notification-hub/providers',
          permissionKey: PermissionKeys.CanReadNotificationHub,
        },
        {
          title: 'Add Provider',
          url: '/notification-hub/providers/new',
          permissionKey: PermissionKeys.CanManageNotificationProviders,
        },
        {
          title: 'Templates List',
          url: '/notification-hub/templates',
          permissionKey: PermissionKeys.CanReadNotificationHub,
        },
        {
          title: 'Add Template',
          url: '/notification-hub/templates/new',
          permissionKey: PermissionKeys.CanManageNotificationTemplates,
        },
        {
          title: 'Campaigns List',
          url: '/notification-hub/campaigns',
          permissionKey: PermissionKeys.CanReadNotificationHub,
        },
        {
          title: 'Create Campaign',
          url: '/notification-hub/campaigns/new',
          permissionKey: PermissionKeys.CanCreateNotificationCampaigns,
        },
        {
          title: 'Approvals',
          url: '/notification-hub/campaigns/approvals',
          permissionKey: PermissionKeys.CanApproveNotificationCampaigns,
        },
        {
          title: 'Delivery Logs',
          url: '/notification-hub/dispatches',
          permissionKey: PermissionKeys.CanReadNotificationHub,
        },
      ],
    },
    {
      title: 'Partner Portal',
      url: '/partner-agent-portal',
      icon: 'Users',
    },
  ],
};
