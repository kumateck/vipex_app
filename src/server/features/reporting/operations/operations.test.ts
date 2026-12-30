import { describe, expect, test } from 'bun:test';
import { BranchType, UserType } from '@/db/schemas/enums';
import { hasRequiredPermissionForPath } from '@/shared/permissions/path-access';
import { operationScope } from './scope';
import { fillStockPeriods, salesPeriods } from './periods';

const user = {
  companyId: 'c',
  sub: 'u',
  email: 'user@example.test',
  branchId: 'local',
  branchType: BranchType.AGENCY,
  permissions: ['CanViewReportCashierShifts'],
};
const period = { from: '2024-01-01', to: '2024-12-31', monthly: true };
describe('operations reporting', () => {
  test('head office may select a branch, branch cashiers cannot select other users or branches', () => {
    expect(
      operationScope({ ...user, userType: UserType.CASHIER }, 'shift-sales', {
        ...period,
        branchId: 'other',
        cashierId: 'other',
      }),
    ).toMatchObject({ branchId: 'local', cashierId: 'u' });
    expect(
      operationScope({ ...user, branchType: BranchType.HEADOFFICE }, 'shift-sales', {
        ...period,
        branchId: 'other',
        cashierId: 'other',
      }),
    ).toMatchObject({ branchId: 'other', cashierId: 'other' });
    expect(() => operationScope({ ...user, branchId: null }, 'branch-stock', period)).toThrow();
    expect(() => operationScope({ ...user, companyId: null }, 'shift-sales', period)).toThrow();
  });
  test('parcel reports can omit the start, forcing a through-date pickup query', () => {
    const cutoff = { to: '2026-11-30', waitingOnly: false };
    expect(() => operationScope(user, 'shift-sales', cutoff)).toThrow();
    const scope = operationScope(user, 'branch-stock', cutoff);
    expect(scope).toMatchObject({ waitingOnly: true, monthly: true, from: null });
    expect(scope.until?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(fillStockPeriods(scope, [{ period: '2026-11', received: 5, waiting: 0 }])).toEqual([]);
    for (const invalid of [
      { from: '2026-12-01', to: cutoff.to },
      { to: '2026-02-29' },
      { ...period, from: '2024-02-01' },
      { from: '2023-12-31', to: period.to },
    ])
      expect(() => operationScope(user, 'branch-stock', invalid)).toThrow();
  });
  test('year includes empty months and distinguishes confirmed zero from missing confirmations', () => {
    const scope = operationScope(user, 'shift-sales', period);
    const rows = salesPeriods(
      scope,
      [],
      [
        {
          period: '2024-02-29',
          cashier: 'A',
          branch: 'B',
          accountant: 'C',
          location: null,
          cash: 0,
          mtn: 0,
          telecel: 0,
          airtel: 0,
        },
      ],
    );
    expect(rows).toHaveLength(12);
    expect(rows[0]?.confirmed).toBeNull();
    expect(rows[1]?.confirmed).toBe(0);
    expect(rows[11]?.period).toBe('2024-12');
    expect(fillStockPeriods({ ...scope, monthly: false }, [])).toHaveLength(366);
  });
  test('statistics and detail routes use the corresponding report grants', () => {
    for (const [route, permission] of [
      ['statistics/in-transit-in', 'CanViewReportParcelsInTransitIncoming'],
      ['statistics/in-transit-out', 'CanViewReportParcelsInTransitOutgoing'],
      ['parcels/in-transit-in', 'CanViewReportParcelsInTransitIncoming'],
      ['parcels/in-transit-out', 'CanViewReportParcelsInTransitOutgoing'],
      ['statistics/branch-stock', 'CanViewReportParcelsRegister'],
      ['parcels/branch-stock-by-status', 'CanViewReportParcelsRegister'],
      ['parcels/branch-stock', 'CanViewReportParcelsRegister'],
      ['statistics/shift-sales', 'CanViewReportCashierShifts'],
      ['cashier/shift-sales', 'CanViewReportCashierShifts'],
    ] as const) {
      expect(hasRequiredPermissionForPath('/reports/' + route, [])).toBe(false);
      expect(hasRequiredPermissionForPath('/reports/' + route, [permission])).toBe(true);
    }
  });
});
