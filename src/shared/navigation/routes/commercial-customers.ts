import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const COMMERCIAL_CUSTOMERS_ROUTES: Route = {
  title: 'Commercial',
  menu: [
    {
      title: 'Customer Master ',
      icon: 'Users',
      items: [
        {
          title: 'All Customers',
          url: '/customers',
          permissionKey: PermissionKeys.CanReadCustomers,
        },
        {
          title: 'Merge Customers',
          url: '/customers/booking-merge',
          permissionKey: PermissionKeys.CanMergeCustomers,
        },
        {
          title: 'Customer Messages',
          url: '/customer-messages',
          permissionKey: PermissionKeys.CanReadCustomerMessages,
        },
        // {
        //   title: 'Add Customer',
        //   url: '/customers/create',
        //   permissionKey: PermissionKeys.CanCreateCustomers,
        // },
      ],
    },
  ],
};
