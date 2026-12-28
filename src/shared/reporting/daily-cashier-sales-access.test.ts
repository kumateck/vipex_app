import { describe, expect, test } from 'bun:test';
import { CashierType, UserType } from '../../db/schemas/enums';
import { canSelectDailyCashierSalesCashier as canSelect } from './daily-cashier-sales-access';

const report = ['CanViewReportCashierShifts'];

describe('Daily Cashier Sales cashier selection', () => {
  test('staff with the report grant choose cashiers without accounting access', () => {
    expect(canSelect({ userType: UserType.STAFF, cashierType: null, permissions: report })).toBe(
      true,
    );
  });

  test('cashiers stay on their own sales', () => {
    expect(canSelect({ userType: UserType.CASHIER, permissions: report })).toBe(false);
    expect(
      canSelect({
        userType: UserType.STAFF,
        cashierType: CashierType.SENDING,
        permissions: report,
      }),
    ).toBe(false);
  });

  test('accounting readers keep selection and staff without a grant have none', () => {
    expect(canSelect({ userType: UserType.CASHIER, permissions: ['CanReadAccounting'] })).toBe(
      true,
    );
    expect(canSelect({ userType: UserType.STAFF, permissions: [] })).toBe(false);
    expect(canSelect(null)).toBe(false);
  });
});
