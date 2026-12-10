import { PermissionKeys } from '@/shared/permissions/constants';

/** Any of these lets the accountant dashboard show posted expenses. */
export const ACCOUNTING_POSTING_PERMISSIONS = [
  PermissionKeys.CanCreateDailyCashConfirmation,
  PermissionKeys.CanConfirmDailyCashConfirmation,
  PermissionKeys.CanPostDailyCashConfirmation,
  PermissionKeys.CanCreateExpenseRequest,
  PermissionKeys.CanSubmitExpenseRequest,
  PermissionKeys.CanApproveExpenseRequest,
  PermissionKeys.CanRejectExpenseRequest,
  PermissionKeys.CanPayExpenseRequest,
  PermissionKeys.CanPostExpenseRequest,
] as const;
