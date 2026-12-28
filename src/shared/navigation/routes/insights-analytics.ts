import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const INSIGHTS_ANALYTICS_ROUTES: Route = {
  title: 'Insights',
  menu: [
    {
      title: 'Statistics',
      icon: 'ChartBar',
      items: [
        {
          title: 'Cashier Shift Sales Statistics',
          url: '/reports/statistics/shift-sales',
          permissionKey: PermissionKeys.CanViewReportCashierShifts,
        },
        {
          title: 'Branch Stock Statistics',
          url: '/reports/statistics/branch-stock',
          permissionKey: PermissionKeys.CanViewReportParcelsRegister,
        },
      ],
    },
    {
      title: 'Parcel Analytics',
      url: '/reports/parcels/analytics',
      icon: 'ChartBar',
      permissionKey: PermissionKeys.CanViewReportParcelsStatusSummary,
    },
    {
      title: 'Business Analytics',
      url: '/bi-executive-dashboard',
      icon: 'ChartBar',
    },
  ],
};
