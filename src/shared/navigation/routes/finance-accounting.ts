import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const FINANCE_ACCOUNTING_ROUTES: Route = {
  title: 'Finance',
  menu: [
    {
      title: 'GL & Controls',
      icon: 'BookOpen',
      items: [
        {
          title: 'Daily Cash',
          url: '/accounting/daily-cash',
          permissionKey: PermissionKeys.CanCreateDailyCashConfirmation,
        },
        {
          title: 'Daily Cash Drafts',
          url: '/accounting/daily-cash/drafts',
          permissionKey: PermissionKeys.CanConfirmDailyCashConfirmation,
        },
        {
          title: 'Daily Cash Approvals',
          url: '/accounting/daily-cash/approvals',
          permissionKey: PermissionKeys.CanConfirmDailyCashConfirmation,
        },
        {
          title: 'Daily Cash Recorded',
          url: '/accounting/daily-cash/recorded',
          permissionKey: PermissionKeys.CanPostDailyCashConfirmation,
        },
        {
          title: 'Expenses',
          url: '/accounting/expenses',
          permissionKey: PermissionKeys.CanCreateExpenseRequest,
        },
        {
          title: 'Expense Drafts',
          url: '/accounting/expenses/drafts',
          permissionKey: PermissionKeys.CanSubmitExpenseRequest,
        },
        {
          title: 'Expense Approvals',
          url: '/accounting/expenses/approvals',
          permissionKey: PermissionKeys.CanApproveExpenseRequest,
        },
        {
          title: 'Expense Payments',
          url: '/accounting/expenses/payments',
          permissionKey: PermissionKeys.CanPayExpenseRequest,
        },
        {
          title: 'Expense Posting',
          url: '/accounting/expenses/posting',
          permissionKey: PermissionKeys.CanPostExpenseRequest,
        },
        {
          title: 'Expense History',
          url: '/accounting/expenses/history',
          permissionKey: PermissionKeys.CanReadAccounting,
        },
        {
          title: 'Insights',
          url: '/accounting/reports',
          permissionKey: PermissionKeys.CanReadAccounting,
        },
        {
          title: 'Accounting Setup',
          url: '/accounting/setup',
          permissionKey: PermissionKeys.CanReadAccountingSetup,
        },
        {
          title: 'Journal Entries',
          url: '/accounting/journal-entries',
          permissionKey: PermissionKeys.CanReadAccountingManualEntries,
        },
        {
          title: 'Journal Approvals',
          url: '/accounting/journal-approvals',
          permissionKey: PermissionKeys.CanApproveAccountingManualEntries,
        },
      ],
    },
    {
      title: 'Tax Computation & Filing',
      icon: 'Receipt',
      items: [
        {
          title: 'Tax Data Generation',
          url: '/accounting/tax-data',
          permissionKey: PermissionKeys.CanReadAccounting,
        },
        {
          title: 'Tax Filing',
          url: '/accounting/tax',
          permissionKey: PermissionKeys.CanCreateTaxFilingPeriod,
        },
      ],
    },
    {
      title: 'Cashier Session Mgt',
      icon: 'Wallet',
      items: [
        {
          title: 'Active Sessions',
          url: '/cashier/sessions/active',
          permissionKey: PermissionKeys.CanReadActiveCashierSessions,
        },
        {
          title: 'Session History',
          url: '/cashier/sessions/history',
          permissionKey: PermissionKeys.CanReadCashierSessionsHistory,
        },
        {
          title: 'Open Session',
          url: '/cashier/sessions/open',
          permissionKey: PermissionKeys.CanReadOpenCashierSessions,
        },
        {
          title: 'Close Session',
          url: '/cashier/sessions/close',
          permissionKey: PermissionKeys.CanReadCloseCashierSessions,
        },
      ],
    },
  ],
};
