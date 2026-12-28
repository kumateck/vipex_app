import { UserType } from '../../db/schemas/enums';

type Viewer = {
  userType?: number | null;
  cashierType?: number | null;
  permissions?: readonly string[];
};

/**
 * Whether a viewer may choose locations and cashiers in Daily Cashier Sales.
 * Cashiers see their own sales only. Other staff with the report grant, such as auditors and
 * supervisors, choose within their branch scope. Accounting readers can always choose.
 */
export function canSelectDailyCashierSalesCashier(user: Viewer | null | undefined) {
  if (!user) return false;
  if (user.permissions?.includes('CanReadAccounting')) return true;
  const isCashier = user.userType === UserType.CASHIER || user.cashierType != null;
  return !isCashier && Boolean(user.permissions?.includes('CanViewReportCashierShifts'));
}
