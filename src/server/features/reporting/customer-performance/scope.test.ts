import { expect, test } from 'bun:test';
import { BranchType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { inferRequiredPermissionByPath } from '@/shared/permissions/path-access';
import { resolveCustomerPerformanceScope } from './scope';

const dates = { from: '2026-12-01', to: '2026-12-01', role: 'all' } as const;
const headOffice = { companyId: 'company-a', branchType: BranchType.HEADOFFICE };

test('one Ghana payment day starts and ends at UTC midnight', () => {
  expect(resolveCustomerPerformanceScope(headOffice, dates)).toEqual({
    companyId: 'company-a',
    branchId: undefined,
    from: '2026-12-01T00:00:00.000Z',
    to: '2026-12-01T00:00:00.000Z',
    previousFrom: '2026-11-30T00:00:00.000Z',
    previousTo: '2026-11-30T00:00:00.000Z',
    role: 'all',
  });
});

test('payment branch comes from the branch user session even when a different branch was requested', () => {
  const requested = { ...dates, branchId: 'branch-b', role: 'receiver' } as const;
  expect(resolveCustomerPerformanceScope(headOffice, requested).branchId).toBe('branch-b');
  expect(
    resolveCustomerPerformanceScope({ companyId: 'company-a', branchId: 'branch-a' }, requested),
  ).toMatchObject({ companyId: 'company-a', branchId: 'branch-a', role: 'receiver' });
  expect(() => resolveCustomerPerformanceScope({ companyId: 'company-a' }, requested)).toThrow(
    'branch context',
  );
  expect(() => resolveCustomerPerformanceScope({ branchId: 'branch-a' }, requested)).toThrow(
    'company context',
  );
  expect(inferRequiredPermissionByPath('/reports/customers/top')).toBe(
    PermissionKeys.CanViewReportCustomersTop,
  );
  expect(inferRequiredPermissionByPath('/reports/customers/overdue')).toBe(
    PermissionKeys.CanViewReportCustomersAging,
  );
  expect(inferRequiredPermissionByPath('/reports/customers/inactive')).toBe(
    PermissionKeys.CanViewReportCustomersInactive,
  );
});

test('payment dates must be real, ordered, and at most 366 inclusive days', () => {
  expect(() =>
    resolveCustomerPerformanceScope(headOffice, { ...dates, from: '2026-02-29' }),
  ).toThrow('valid payment dates');
  expect(() => resolveCustomerPerformanceScope(headOffice, { ...dates, to: '2026-11-30' })).toThrow(
    '1 to 366',
  );
  expect(() =>
    resolveCustomerPerformanceScope(headOffice, { ...dates, from: '2025-12-01', to: '2026-12-02' }),
  ).toThrow('1 to 366');
  expect(resolveCustomerPerformanceScope(headOffice, { ...dates, from: '2025-12-01' }).from).toBe(
    '2025-12-01T00:00:00.000Z',
  );
});
