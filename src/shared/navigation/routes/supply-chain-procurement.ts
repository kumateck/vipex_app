import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const SUPPLY_CHAIN_PROCUREMENT_ROUTES: Route = {
  title: 'Supply Chain',
  menu: [
    {
      title: 'Sourcing & Purchasing',
      icon: 'BookOpen',
      items: [
        {
          title: 'Suppliers List',
          url: '/procurement/suppliers',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        // {
        //   title: 'Create Supplier',
        //   url: '/procurement/suppliers/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementSuppliers,
        // },
        {
          title: 'Request List',
          url: '/procurement/purchase-requests',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        {
          title: 'Demands List',
          url: '/procurement/demands',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        // {
        //   title: 'Create Demand',
        //   url: '/procurement/demands/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        // },
        {
          title: 'Fleet Intake',
          url: '/procurement/demands/fleet-low-stock',
          permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        },
        {
          title: 'Inventory Intake',
          url: '/procurement/demands/inventory-low-stock',
          permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        },
        {
          title: 'Demand Consolidations',
          url: '/procurement/demands/consolidations',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        // {
        //   title: 'Create Consolidation',
        //   url: '/procurement/demands/consolidations/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        // },
        {
          title: 'Demand Approvals',
          url: '/procurement/demands/approvals',
          permissionKey: PermissionKeys.CanApproveProcurementPurchaseRequests,
        },
        {
          title: 'Supplier Quotes',
          url: '/procurement/supplier-quotes',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        // {
        //   title: 'Create Quote',
        //   url: '/procurement/supplier-quotes/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        // },
        {
          title: 'Purchase Orders',
          url: '/procurement/purchase-orders',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        // {
        //   title: 'Create PO',
        //   url: '/procurement/purchase-orders/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        // },
        {
          title: 'Goods Receipts',
          url: '/procurement/goods-receipts',
          permissionKey: PermissionKeys.CanReadProcurement,
        },
        // {
        //   title: 'Create Receipt',
        //   url: '/procurement/goods-receipts/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        // },
        // {
        //   title: 'Create Request',
        //   url: '/procurement/purchase-requests/new',
        //   permissionKey: PermissionKeys.CanCreateProcurementPurchaseRequests,
        // },
        {
          title: 'Approvals',
          url: '/procurement/purchase-requests/approvals',
          permissionKey: PermissionKeys.CanApproveProcurementPurchaseRequests,
        },
      ],
    },
  ],
};
