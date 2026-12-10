import { PermissionKeys } from '@/shared/permissions/constants';
import type { MenuItem } from '../types';

export const REPORTS_FINANCE_PAYROLL: MenuItem[] = [
  {
    title: 'Financial Statements & Ledger Reports',
    icon: 'ChartBar',
    items: [
      {
        title: 'Trial Balance',
        url: '/reports/financial/trial-balance',
        permissionKey: PermissionKeys.CanViewReportFinancialTrialBalance,
      },
      {
        title: 'Account Statement',
        url: '/reports/financial/account-statement',
        permissionKey: PermissionKeys.CanViewReportFinancialAccountStatement,
      },
      {
        title: 'Income Statement',
        url: '/reports/financial/income-statement',
        permissionKey: PermissionKeys.CanViewReportFinancialIncomeStatement,
      },
      {
        title: 'Profit & Loss',
        url: '/reports/financial/profit-loss',
        permissionKey: PermissionKeys.CanViewReportFinancialProfitLoss,
      },
      {
        title: 'Balance Sheet',
        url: '/reports/financial/balance-sheet',
        permissionKey: PermissionKeys.CanViewReportFinancialBalanceSheet,
      },
      {
        title: 'Cash Flow',
        url: '/reports/financial/cash-flow',
        permissionKey: PermissionKeys.CanViewReportFinancialCashFlow,
      },
      {
        title: 'General Ledger',
        url: '/reports/financial/general-ledger',
        permissionKey: PermissionKeys.CanViewReportFinancialGeneralLedger,
      },
      {
        title: 'Journal Listing',
        url: '/reports/financial/journal-listing',
        permissionKey: PermissionKeys.CanViewReportFinancialJournalListing,
      },
      {
        title: 'Account Activity',
        url: '/reports/financial/account-activity',
        permissionKey: PermissionKeys.CanViewReportFinancialAccountActivity,
      },
    ],
  },

  {
    title: 'Branch & Performance',
    icon: 'BuildingComplex',
    items: [
      {
        title: 'Monthly Branch Summary',
        url: '/reports/branch/monthly-summary',
        permissionKey: PermissionKeys.CanViewReportBranchMonthlySummary,
      },
      {
        title: 'Branch Revenue',
        url: '/reports/branch/revenue',
        permissionKey: PermissionKeys.CanViewReportBranchRevenue,
      },
      {
        title: 'Branch Expense',
        url: '/reports/branch/expense',
        permissionKey: PermissionKeys.CanViewReportBranchExpense,
      },
      {
        title: 'Branch Profit Summary',
        url: '/reports/branch/profit-summary',
        permissionKey: PermissionKeys.CanViewReportBranchProfitSummary,
      },
      {
        title: 'Payroll Cost by Branch',
        url: '/reports/branch/payroll-cost',
        permissionKey: PermissionKeys.CanViewReportBranchPayrollCost,
      },
    ],
  },

  {
    title: 'Payroll & Payslips',
    icon: 'Wallet',
    items: [
      {
        title: 'Payslip',
        url: '/reports/payroll/payslip',
        permissionKey: PermissionKeys.CanViewReportPayrollPayslip,
      },
      {
        title: 'Payroll Cycle Summary',
        url: '/reports/payroll/cycle-summary',
        permissionKey: PermissionKeys.CanViewReportPayrollCycleSummary,
      },
      {
        title: 'Gross to Net',
        url: '/reports/payroll/gross-to-net',
        permissionKey: PermissionKeys.CanViewReportPayrollGrossToNet,
      },
      {
        title: 'Payroll Register (Employee)',
        url: '/reports/payroll/register-employee',
        permissionKey: PermissionKeys.CanViewReportPayrollRegisterEmployee,
      },
      {
        title: 'Payroll Register (Branch)',
        url: '/reports/payroll/register-branch',
        permissionKey: PermissionKeys.CanViewReportPayrollRegisterBranch,
      },
      {
        title: 'Payroll Register (Department)',
        url: '/reports/payroll/register-department',
        permissionKey: PermissionKeys.CanViewReportPayrollRegisterDepartment,
      },
      {
        title: 'Earnings Report',
        url: '/reports/payroll/earnings',
        permissionKey: PermissionKeys.CanViewReportPayrollEarnings,
      },
      {
        title: 'Deductions Report',
        url: '/reports/payroll/deductions',
        permissionKey: PermissionKeys.CanViewReportPayrollDeductions,
      },
      {
        title: 'Overtime Report',
        url: '/reports/payroll/overtime',
        permissionKey: PermissionKeys.CanViewReportPayrollOvertime,
      },
      {
        title: 'Payroll Comparison',
        url: '/reports/payroll/comparison',
        permissionKey: PermissionKeys.CanViewReportPayrollComparison,
      },
      {
        title: 'Bank Payment Schedule',
        url: '/reports/payroll/bank-schedule',
        permissionKey: PermissionKeys.CanViewReportPayrollBankSchedule,
      },
      {
        title: 'Mobile Money Schedule',
        url: '/reports/payroll/momo-schedule',
        permissionKey: PermissionKeys.CanViewReportPayrollMomoSchedule,
      },
      {
        title: 'Cash Payment Schedule',
        url: '/reports/payroll/cash-schedule',
        permissionKey: PermissionKeys.CanViewReportPayrollCashSchedule,
      },
      {
        title: 'Payroll Journal Posting',
        url: '/reports/payroll/journal-posting',
        permissionKey: PermissionKeys.CanViewReportPayrollJournalPosting,
      },
    ],
  },
];
