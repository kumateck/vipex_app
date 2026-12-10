import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const WORKSPACE_ROUTES: Route = {
  title: 'Workspace',
  menu: [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: 'LayoutDashboard',
    },
    {
      title: 'Super Search',
      url: '/parcels',
      icon: 'Package',
      permissionKey: PermissionKeys.CanReadParcels,
    },
    {
      title: 'AI Insights Chat',
      url: '/ai-chat',
      icon: 'Sparkles',
      permissionKey: PermissionKeys.CanUseAIChat,
    },
    {
      title: 'Internal Communication',
      icon: 'MessageSquare',
      items: [
        {
          title: 'Team Chat',
          url: '/communication/chat',
        },
        {
          title: 'Calls',
          url: '/communication/calls',
        },
        {
          title: 'Meetings',
          url: '/communication/meetings',
        },
        {
          title: 'Events',
          url: '/communication/events',
        },
        {
          title: 'Reported messages',
          url: '/communication/moderation',
          permissionKey: PermissionKeys.CanModerateCommunicationMessages,
        },
      ],
    },
    {
      title: 'Appearance',
      url: '/settings/appearance',
      icon: 'Palette',
    },
    {
      title: 'Help Center',
      url: '/help',
      icon: 'CircleQuestionMark',
    },
  ],
};
