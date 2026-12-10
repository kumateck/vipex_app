import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const SUPPLY_CHAIN_INVENTORY_ROUTES: Route = {
  title: 'Supply Chain',
  menu: [
    {
      title: 'Inventory Control',
      icon: 'Package2',
      items: [
        {
          title: 'All Inventory',
          url: '/inventory',
          permissionKey: PermissionKeys.CanReadInventoryOverview,
        },
        {
          title: 'Products',
          url: '/inventory/products',
          permissionKey: PermissionKeys.CanReadProducts,
        },
        {
          title: 'Categories',
          url: '/inventory/categories',
          permissionKey: PermissionKeys.CanReadProductCategories,
        },
        {
          title: 'Locations',
          url: '/inventory/locations',
          permissionKey: PermissionKeys.CanReadInventoryLocations,
        },
        {
          title: 'Stock Levels',
          url: '/inventory/stock-levels',
          permissionKey: PermissionKeys.CanReadStockLevels,
        },
        {
          title: 'Stock Lots',
          url: '/inventory/stock-lots',
          permissionKey: PermissionKeys.CanReadStockLevels,
        },
        {
          title: 'Lot Expiry Alerts',
          url: '/inventory/stock-lots/expiry-alerts',
          permissionKey: PermissionKeys.CanReadStockLevels,
        },
        {
          title: 'Lot Analytics',
          url: '/inventory/stock-lots/analytics',
          permissionKey: PermissionKeys.CanReadStockLevels,
        },
        {
          title: 'Operate Daily Inventory',
          children: [
            {
              title: 'Stock Movements',
              url: '/inventory/stock-movements',
              permissionKey: PermissionKeys.CanReadStockMovements,
            },
            {
              title: 'Stock Adjustments',
              url: '/inventory/stock-adjustments',
              permissionKey: PermissionKeys.CanReadStockAdjustments,
            },
            {
              title: 'Consumption',
              url: '/inventory/stock-consumption',
              permissionKey: PermissionKeys.CanReadStockMovements,
            },
            {
              title: 'Stock Count Sessions',
              url: '/inventory/stock-count-sessions',
              permissionKey: PermissionKeys.CanReadStockLevels,
            },
            {
              title: 'Transfer Shipments',
              url: '/inventory/stock-transfers',
              permissionKey: PermissionKeys.CanReadStockTransfers,
            },
            {
              title: 'Inventory Monitoring',
              url: '/inventory/monitoring',
              permissionKey: PermissionKeys.CanReadInventoryOverview,
            },
            {
              title: 'Reorder Suggestions',
              url: '/inventory/reorder-suggestions',
              permissionKey: PermissionKeys.CanReadInventoryOverview,
            },
          ],
        },
        {
          title: 'Stock Requests (Primary)',
          children: [
            {
              title: 'My Requests',
              url: '/inventory/stock-requests',
              permissionKey: PermissionKeys.CanReadStockRequests,
            },
            {
              title: 'Issue Queue',
              url: '/inventory/stock-requests/issue',
              permissionKey: PermissionKeys.CanReadStockRequests,
            },
            {
              title: 'Acknowledge Queue',
              url: '/inventory/stock-requests/receive',
              permissionKey: PermissionKeys.CanReadStockRequests,
            },
          ],
        },
        {
          title: 'Stock Reservations',
          url: '/inventory/stock-reservations',
          permissionKey: PermissionKeys.CanReadStockRequests,
        },
        {
          title: 'Reservation Exceptions',
          url: '/inventory/stock-reservations/exceptions',
          permissionKey: PermissionKeys.CanReadStockRequests,
        },
        {
          title: 'Allocation Policy',
          url: '/inventory/stock-allocation-policy',
          permissionKey: PermissionKeys.CanApproveStockRequest,
        },
        {
          title: 'Stock Maintenance',
          url: '/inventory/stock-maintenance',
          permissionKey: PermissionKeys.CanReadStockMaintenanceRecords,
        },
        {
          title: 'Approval Policies',
          url: '/inventory/approval-policies',
          permissionKey: PermissionKeys.CanReadInventoryApprovalPolicies,
        },
        {
          title: 'Approval Requests',
          url: '/inventory/approval-requests',
          permissionKey: PermissionKeys.CanReadInventoryApprovalRequests,
        },
        {
          title: 'Valuation',
          url: '/inventory/valuation',
          permissionKey: PermissionKeys.CanReadInventoryValuation,
        },
        {
          title: 'Replenishment Proposals',
          url: '/inventory/replenishment-proposals',
          permissionKey: PermissionKeys.CanReadReplenishmentProposals,
        },
        {
          title: 'Inventory Tasks',
          url: '/inventory/tasks',
          permissionKey: PermissionKeys.CanReadInventoryTasks,
        },
        {
          title: 'Audit Journal',
          url: '/inventory/audit/journal',
          permissionKey: PermissionKeys.CanReadInventoryAuditJournal,
        },
        {
          title: 'Enterprise KPIs',
          url: '/inventory/reports/enterprise-kpis',
          permissionKey: PermissionKeys.CanReadInventoryEnterpriseKpis,
        },
      ],
    },
  ],
};
