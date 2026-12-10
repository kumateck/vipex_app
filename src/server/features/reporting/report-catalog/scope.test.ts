import { describe, expect, test } from 'bun:test';
import { BranchType } from '@/db/schemas/enums';
import { resolveCatalogScope } from './scope';

const headOffice = { companyId: 'c1', branchId: 'hq', branchType: BranchType.HEADOFFICE };
const branchUser = { companyId: 'c1', branchId: 'b1', branchType: BranchType.AGENCY };
const dated = { dated: true };

describe('resolveCatalogScope', () => {
  test('requires the company context', () => {
    expect(() => resolveCatalogScope({ branchId: 'b1' }, {}, {})).toThrow();
  });

  test('head office may choose any branch, or none', () => {
    expect(resolveCatalogScope(headOffice, { branchId: 'b2' }, {}).branchId).toBe('b2');
    expect(resolveCatalogScope(headOffice, {}, {}).branchId).toBeNull();
  });

  test('a branch user is locked to their own branch', () => {
    expect(resolveCatalogScope(branchUser, { branchId: 'b2' }, {}).branchId).toBe('b1');
    expect(resolveCatalogScope(branchUser, {}, {}).branchId).toBe('b1');
    expect(() => resolveCatalogScope({ ...branchUser, branchId: null }, {}, {})).toThrow();
  });

  test('a dated report needs a valid range of 1 to 366 days', () => {
    const scope = resolveCatalogScope(headOffice, { from: '2026-12-01', to: '2026-12-07' }, dated);
    expect(scope.from?.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(scope.until?.toISOString()).toBe('2026-12-08T00:00:00.000Z');
    expect(
      resolveCatalogScope(
        headOffice,
        { from: '2026-12-01', to: '2026-12-01' },
        dated,
      ).until?.toISOString(),
    ).toBe('2026-12-02T00:00:00.000Z');
    expect(() => resolveCatalogScope(headOffice, { to: '2026-12-07' }, dated)).toThrow();
    expect(() =>
      resolveCatalogScope(headOffice, { from: '2026-12-07', to: '2026-12-01' }, dated),
    ).toThrow();
    expect(() =>
      resolveCatalogScope(headOffice, { from: '2025-01-01', to: '2026-01-02' }, dated),
    ).toThrow();
    expect(() =>
      resolveCatalogScope(headOffice, { from: '2026-02-30', to: '2026-03-01' }, dated),
    ).toThrow();
  });

  test('undated reports ignore the range', () => {
    const scope = resolveCatalogScope(headOffice, { from: 'bad' }, {});
    expect(scope.from).toBeNull();
    expect(scope.until).toBeNull();
  });

  test('required parameters must be present', () => {
    const report = { required: ['payrollCycleId', 'employeeId'] as const };
    expect(() => resolveCatalogScope(headOffice, { payrollCycleId: 'p1' }, report)).toThrow();
    const scope = resolveCatalogScope(
      headOffice,
      { payrollCycleId: 'p1', employeeId: 'e1' },
      report,
    );
    expect(scope.payrollCycleId).toBe('p1');
    expect(scope.employeeId).toBe('e1');
  });
});
