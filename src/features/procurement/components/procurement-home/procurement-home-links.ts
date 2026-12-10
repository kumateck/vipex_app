import { PermissionKeys } from '@/shared/permissions/constants';

type ProcurementHomeLink = {
  to: string;
  label: string;
  permission: (typeof PermissionKeys)[keyof typeof PermissionKeys];
  primary?: boolean;
};

const READ = PermissionKeys.CanReadProcurement;
const CREATE = PermissionKeys.CanCreateProcurementPurchaseRequests;
const APPROVE = PermissionKeys.CanApproveProcurementPurchaseRequests;

/** Procurement workflows grouped for the home page; each link keeps its own permission. */
export const PROCUREMENT_HOME_GROUPS: { title: string; links: ProcurementHomeLink[] }[] = [
  {
    title: 'Suppliers',
    links: [
      { to: '/procurement/suppliers', label: 'Suppliers list', permission: READ },
      {
        to: '/procurement/suppliers/new',
        label: 'Create supplier',
        permission: PermissionKeys.CanCreateProcurementSuppliers,
      },
    ],
  },
  {
    title: 'Demands',
    links: [
      { to: '/procurement/demands', label: 'Demands list', permission: READ },
      { to: '/procurement/demands/new', label: 'Create demand', permission: CREATE },
      {
        to: '/procurement/demands/fleet-low-stock',
        label: 'Fleet low-stock intake',
        permission: CREATE,
      },
      {
        to: '/procurement/demands/inventory-low-stock',
        label: 'Inventory low-stock intake',
        permission: CREATE,
      },
      {
        to: '/procurement/demands/consolidations',
        label: 'Demand consolidations',
        permission: READ,
      },
      {
        to: '/procurement/demands/consolidations/new',
        label: 'Create consolidation',
        permission: CREATE,
      },
      { to: '/procurement/demands/approvals', label: 'Demand approvals', permission: APPROVE },
    ],
  },
  {
    title: 'Purchase requests',
    links: [
      { to: '/procurement/purchase-requests', label: 'Purchase request list', permission: READ },
      {
        to: '/procurement/purchase-requests/new',
        label: 'Create purchase request',
        permission: CREATE,
      },
      {
        to: '/procurement/purchase-requests/approvals',
        label: 'Approvals',
        permission: APPROVE,
        primary: true,
      },
    ],
  },
  {
    title: 'Quotes and orders',
    links: [
      { to: '/procurement/supplier-quotes', label: 'Supplier quotes', permission: READ },
      {
        to: '/procurement/supplier-quotes/new',
        label: 'Create supplier quote',
        permission: CREATE,
      },
      { to: '/procurement/purchase-orders', label: 'Purchase orders', permission: READ },
      {
        to: '/procurement/purchase-orders/new',
        label: 'Create purchase order',
        permission: CREATE,
      },
    ],
  },
  {
    title: 'Receiving and policies',
    links: [
      { to: '/procurement/goods-receipts', label: 'Goods receipts', permission: READ },
      { to: '/procurement/goods-receipts/new', label: 'Create goods receipt', permission: CREATE },
      { to: '/procurement/fleet-policies', label: 'Fleet policy rules', permission: READ },
      {
        to: '/procurement/fleet-policies/new',
        label: 'Create fleet policy rule',
        permission: CREATE,
      },
    ],
  },
];
