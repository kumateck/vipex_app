import { PermissionKeys } from '@/shared/permissions/constants';
import type { MenuItem } from '../types';

export const REPORTS_OPERATIONS_AUDIT: MenuItem[] = [
  {
    title: 'Parcels & Logistics',
    icon: 'Truck',
    items: [
      {
        title: 'Booking Register',
        url: '/reports/parcels/bookings',
        permissionKey: PermissionKeys.CanViewReportParcelsBookings,
      },
      {
        title: 'Parcel Register',
        url: '/reports/parcels/register',
        permissionKey: PermissionKeys.CanViewReportParcelsRegister,
      },
      {
        title: 'Branch Stock Report',
        url: '/reports/parcels/branch-stock',
        permissionKey: PermissionKeys.CanViewReportParcelsRegister,
      },
      {
        title: 'Branch Stock by Status Report',
        url: '/reports/parcels/branch-stock-by-status',
        permissionKey: PermissionKeys.CanViewReportParcelsRegister,
      },
      {
        title: 'Daily Parcel Audit',
        url: '/reports/parcels/daily-audit',
        permissionKey: PermissionKeys.CanViewReportParcelsDailyAudit,
      },
      {
        title: 'Parcel Tracking',
        url: '/reports/parcels/tracking',
        permissionKey: PermissionKeys.CanViewReportParcelsTracking,
      },
      {
        title: 'In-Transit Outgoing',
        url: '/reports/parcels/in-transit-out',
        permissionKey: PermissionKeys.CanViewReportParcelsInTransitOutgoing,
      },
      {
        title: 'In-Transit Incoming',
        url: '/reports/parcels/in-transit-in',
        permissionKey: PermissionKeys.CanViewReportParcelsInTransitIncoming,
      },
      {
        title: 'Delivered Parcels',
        url: '/reports/parcels/delivered',
        permissionKey: PermissionKeys.CanViewReportParcelsDelivered,
      },
      {
        title: 'Undelivered Parcels',
        url: '/reports/parcels/failed',
        permissionKey: PermissionKeys.CanViewReportParcelsFailed,
      },
      {
        title: 'Home Delivery Fee Charges',
        url: '/reports/parcels/home-delivery-fees',
        permissionKey: PermissionKeys.CanViewReportParcelsHomeDeliveryFees,
      },
      {
        title: 'Parcel Aging',
        url: '/reports/parcels/aging',
        permissionKey: PermissionKeys.CanViewReportParcelsAging,
      },
      {
        title: 'Uncollected Parcels',
        url: '/reports/parcels/uncollected',
        permissionKey: PermissionKeys.CanViewReportParcelsUncollected,
      },
    ],
  },

  {
    title: 'Consignments & Transfers',
    icon: 'Repeat',
    items: [
      {
        title: 'Consignment Manifest',
        url: '/reports/consignments/manifest',
        permissionKey: PermissionKeys.CanViewReportConsignmentsManifest,
      },
      {
        title: 'Consignment Summary',
        url: '/reports/consignments/summary',
        permissionKey: PermissionKeys.CanViewReportConsignmentsSummary,
      },
      {
        title: 'Branch Dispatch Manifest',
        url: '/reports/consignments/dispatch',
        permissionKey: PermissionKeys.CanViewReportConsignmentsDispatch,
      },
      {
        title: 'Branch Receiving Manifest',
        url: '/reports/consignments/receiving',
        permissionKey: PermissionKeys.CanViewReportConsignmentsReceiving,
      },
      {
        title: 'Internal Transfers',
        url: '/reports/transfers/internal',
        permissionKey: PermissionKeys.CanViewReportTransfersInternal,
      },
      {
        title: 'Pending Transfers',
        url: '/reports/transfers/pending',
        permissionKey: PermissionKeys.CanViewReportTransfersPending,
      },
      {
        title: 'Acknowledged Transfers',
        url: '/reports/transfers/acknowledged',
        permissionKey: PermissionKeys.CanViewReportTransfersAcknowledged,
      },
    ],
  },

  {
    title: 'Cashier & Shift',
    icon: 'Clock',
    items: [
      {
        title: 'Shift Sessions',
        url: '/reports/cashier/shifts',
        permissionKey: PermissionKeys.CanViewReportCashierShifts,
      },
      {
        title: 'Cashier Shift Sales Report',
        url: '/reports/cashier/shift-sales',
        permissionKey: PermissionKeys.CanViewReportCashierShifts,
      },
      {
        title: 'Open Shifts',
        url: '/reports/cashier/open-shifts',
        permissionKey: PermissionKeys.CanViewReportCashierOpenShifts,
      },
      {
        title: 'Closed Shifts',
        url: '/reports/cashier/closed-shifts',
        permissionKey: PermissionKeys.CanViewReportCashierClosedShifts,
      },
      {
        title: 'Shift Revenue',
        url: '/reports/cashier/revenue',
        permissionKey: PermissionKeys.CanViewReportCashierRevenue,
      },
      {
        title: 'Cashier Summary',
        url: '/reports/cashier/summary',
        permissionKey: PermissionKeys.CanViewReportCashierSummary,
      },
      {
        title: 'Cashier Variance',
        url: '/reports/cashier/variance',
        permissionKey: PermissionKeys.CanViewReportCashierVariance,
      },
      {
        title: 'Payment Method Mix',
        url: '/reports/cashier/payment-mix',
        permissionKey: PermissionKeys.CanViewReportCashierPaymentMix,
      },
    ],
  },

  {
    title: 'Inventory',
    icon: 'Package',
    items: [
      {
        title: 'Stock Levels',
        url: '/reports/inventory/stock-levels',
        permissionKey: PermissionKeys.CanViewReportInventoryStockLevels,
      },
      {
        title: 'Low Stock',
        url: '/reports/inventory/low-stock',
        permissionKey: PermissionKeys.CanViewReportInventoryLowStock,
      },
      {
        title: 'Stock Movement',
        url: '/reports/inventory/movement',
        permissionKey: PermissionKeys.CanViewReportInventoryMovement,
      },
      {
        title: 'Stock Adjustments',
        url: '/reports/inventory/adjustments',
        permissionKey: PermissionKeys.CanViewReportInventoryAdjustments,
      },
      {
        title: 'Stock Transfers',
        url: '/reports/inventory/transfers',
        permissionKey: PermissionKeys.CanViewReportInventoryTransfers,
      },
      {
        title: 'Inventory by Location',
        url: '/reports/inventory/by-location',
        permissionKey: PermissionKeys.CanViewReportInventoryByLocation,
      },
      {
        title: 'Product Master List',
        url: '/reports/inventory/products',
        permissionKey: PermissionKeys.CanViewReportInventoryProducts,
      },
    ],
  },

  {
    title: 'Audit & Compliance Reports',
    icon: 'ShieldCheck',
    items: [
      {
        title: 'External Audit Evidence',
        url: '/reports/audit/evidence',
        permissionKey: PermissionKeys.CanViewAuditLedgerEvidence,
      },
      {
        title: 'Audit Trail by User',
        url: '/reports/audit/user',
        permissionKey: PermissionKeys.CanViewReportAuditUser,
      },
      {
        title: 'Audit Trail by Module',
        url: '/reports/audit/module',
        permissionKey: PermissionKeys.CanViewReportAuditModule,
      },
      {
        title: 'Audit Trail by Entity',
        url: '/reports/audit/entity',
        permissionKey: PermissionKeys.CanViewReportAuditEntity,
      },
      {
        title: 'Suspicious Changes',
        url: '/reports/audit/suspicious',
        permissionKey: PermissionKeys.CanViewReportAuditSuspicious,
      },
      {
        title: 'Deleted Records',
        url: '/reports/audit/deleted',
        permissionKey: PermissionKeys.CanViewReportAuditDeleted,
      },
      {
        title: 'User Role Permissions',
        url: '/reports/audit/roles',
        permissionKey: PermissionKeys.CanViewReportAuditRoles,
      },
    ],
  },
];
