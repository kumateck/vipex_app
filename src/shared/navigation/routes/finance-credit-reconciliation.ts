import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const FINANCE_CREDIT_RECONCILIATION_ROUTES: Route = {
  title: 'Finance',
  menu: [
    {
      title: 'Customer Wallet & Credit Control',
      icon: 'Wallet',
      items: [
        {
          title: 'Accounts List',
          url: '/customer-wallet-credit/accounts',
          permissionKey: PermissionKeys.CanReadCustomerWalletCredit,
        },
        {
          title: 'Create Payment',
          url: '/customer-wallet-credit/payments/new',
          permissionKey: PermissionKeys.CanCreateCustomerWalletCreditPayments,
        },
        {
          title: 'Approvals',
          url: '/customer-wallet-credit/approvals',
          permissionKey: PermissionKeys.CanApproveCustomerWalletCreditControls,
        },
      ],
    },
    {
      title: 'Operational Reconciliation',
      icon: 'Receipt',
      items: [
        {
          title: 'Session List',
          url: '/reconciliation/sessions',
          permissionKey: PermissionKeys.CanReadReconciliation,
        },
        {
          title: 'Create Session',
          url: '/reconciliation/sessions/new',
          permissionKey: PermissionKeys.CanCreateReconciliationSessions,
        },
        {
          title: 'Session Approvals',
          url: '/reconciliation/sessions/approvals',
          permissionKey: PermissionKeys.CanApproveReconciliationSessions,
        },
        {
          title: 'Settlement List',
          url: '/reconciliation/bank-settlements',
          permissionKey: PermissionKeys.CanReadReconciliation,
        },
        {
          title: 'Create Settlement',
          url: '/reconciliation/bank-settlements/new',
          permissionKey: PermissionKeys.CanCreateReconciliationBankSettlements,
        },
        {
          title: 'Settlement Approvals',
          url: '/reconciliation/bank-settlements/approvals',
          permissionKey: PermissionKeys.CanApproveReconciliationBankSettlements,
        },
      ],
    },
  ],
};
