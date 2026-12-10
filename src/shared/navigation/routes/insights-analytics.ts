import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const INSIGHTS_ANALYTICS_ROUTES: Route = {
  title: 'Insights',
  menu: [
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
