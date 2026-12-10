import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const TECHNOLOGY_PLATFORM_ROUTES: Route = {
  title: 'Technology',
  menu: [
    {
      title: 'Platform Configuration',
      icon: 'Building',
      items: [
        {
          title: 'Company Profile',
          url: '/settings/company',
          permissionKey: PermissionKeys.CanReadCompanyProfile,
        },
        {
          title: 'SMS Configuration',
          url: '/settings/sms',
          permissionKey: PermissionKeys.CanReadCompanyProfile,
        },
        {
          title: 'WhatsApp Settings',
          url: '/settings/whatsapp',
          permissionKey: PermissionKeys.CanReadCompanyProfile,
        },
        {
          title: 'WhatsApp Spend',
          url: '/settings/whatsapp/spend',
          permissionKey: PermissionKeys.CanViewWhatsAppSpend,
        },
        {
          title: 'Module Management',
          url: '/settings/modules',
          permissionKey: PermissionKeys.CanManageCompanyModules,
        },
        {
          title: 'Parcel Ageing',
          url: '/settings/parcel-ageing',
          permissionKey: PermissionKeys.CanManageParcelAgeingPolicy,
        },
        {
          title: 'Printer Routing',
          url: '/settings/printer-routing',
          permissionKey: PermissionKeys.CanManagePrinterRouting,
        },
        {
          title: 'Device Approvals',
          url: '/settings/devices',
          permissionKey: PermissionKeys.CanApproveRegisteredDevices,
        },
        {
          title: 'Branch Management',
          url: '/branches',
          permissionKey: PermissionKeys.CanReadBranches,
        },
        {
          title: 'Location Management',
          url: '/locations',
          permissionKey: PermissionKeys.CanReadLocations,
        },
        {
          title: 'Warehouse Management',
          url: '/warehouses',
          permissionKey: PermissionKeys.CanReadWarehouses,
        },
        {
          title: 'Card Management',
          url: '/settings/cards',
          permissionKey: PermissionKeys.CanReadCards,
        },

        {
          title: 'App Updates',
          url: '/settings/app-updates',
        },
      ],
    },
  ],
};
