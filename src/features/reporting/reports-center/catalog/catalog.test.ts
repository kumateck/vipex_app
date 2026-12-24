import { describe, expect, test } from 'bun:test';
import type { ReportLoadFilters } from '../types/reports-center.types';
import { catalogParams, missingRequired } from './catalog-params';
import { CATALOG_REPORT_DEFS } from './catalog-reports';

const filters: ReportLoadFilters = {
  reportKey: 'hr-new-hires',
  branchId: 'b1',
  destinationBranchId: null,
  departmentId: 'd1',
  employeeId: null,
  customerId: null,
  payrollCycleId: null,
  riderUserId: null,
  deliveryCashierUserId: null,
  from: '2026-12-01',
  to: '2026-12-07',
  employeeStatus: null,
  leaveStatus: null,
  cashConfirmationStatus: null,
  expenseRequestStatus: null,
  creditAgingBucket: null,
  deliveryStatus: 'awaiting-cashier',
  feeCharge: 'with-fee',
  employeeSearch: '',
};

/** A row whose every field is missing, as a sparse or legacy record would be. */
const sparseRow = new Proxy({}, { get: () => null }) as Record<string, unknown>;

describe('catalog report parameters', () => {
  test('send only the parameters the report offers, and only those chosen', () => {
    expect(catalogParams(CATALOG_REPORT_DEFS['hr-new-hires'], filters)).toEqual({
      branchId: 'b1',
      departmentId: 'd1',
      from: '2026-12-01',
      to: '2026-12-07',
    });
    expect(catalogParams(CATALOG_REPORT_DEFS['parcels-aging'], filters)).toEqual({
      branchId: 'b1',
    });
    expect(catalogParams(CATALOG_REPORT_DEFS['parcels-home-delivery-fees'], filters)).toEqual({
      branchId: 'b1',
      deliveryStatus: 'awaiting-cashier',
      feeCharge: 'with-fee',
      from: '2026-12-01',
      to: '2026-12-07',
    });
    expect(catalogParams(CATALOG_REPORT_DEFS['customers-master-list'], filters)).toEqual({});
  });

  test('report a missing required parameter', () => {
    const payslip = CATALOG_REPORT_DEFS['payroll-payslip'];
    expect(missingRequired(payslip, filters)).toBe(true);
    expect(missingRequired(payslip, { ...filters, payrollCycleId: 'p1' })).toBe(true);
    expect(missingRequired(payslip, { ...filters, payrollCycleId: 'p1', employeeId: 'e1' })).toBe(
      false,
    );
    expect(missingRequired(CATALOG_REPORT_DEFS['hr-by-status'], filters)).toBe(false);
  });
});

describe('catalog report views', () => {
  const defs = Object.values(CATALOG_REPORT_DEFS);

  test.each(defs.map((def) => [def.key, def] as const))(
    '%s builds from no rows and from sparse rows',
    (_key, def) => {
      const empty = def.build([]);
      for (const section of empty.sections) expect(section.rows).toEqual([]);
      const view = def.build([sparseRow, sparseRow]);
      for (const section of view.sections) {
        for (const row of section.rows) {
          expect(row).toHaveLength(section.headers.length);
          for (const cell of row) expect(typeof cell === 'string' || cell === null).toBe(true);
        }
      }
      for (const item of view.summary) expect(typeof item.value).toBe('string');
    },
  );

  test('group fields name real columns', () => {
    for (const def of defs) {
      for (const section of def.build([sparseRow]).sections) {
        for (const group of section.groups ?? []) {
          for (const field of group.fields) expect(section.headers).toContain(field);
        }
      }
    }
  });
});
