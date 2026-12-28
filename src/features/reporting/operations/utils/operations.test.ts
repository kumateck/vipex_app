import { test, expect } from 'bun:test';
import { initialFilters, periodQuery, invalidPeriod } from './filters';
import { stockSections } from './stock';
import { salesSections } from './sales';
import { reportCsvSections } from '../../reports-center/utils/report-csv';
import { salesPeriods } from '@/server/features/reporting/operations/periods';
import { operationScope } from '@/server/features/reporting/operations/scope';

test('both reports ignore stale department and office selections when switching views', () => {
  const draft = { ...initialFilters(false), departmentId: 'd', cashierId: 'c', officeId: 'o' };
  const sales = periodQuery(draft, false);
  const stock = periodQuery(draft, true);
  expect(sales).not.toHaveProperty('departmentId');
  expect(stock).not.toHaveProperty('departmentId');
  expect(sales.cashierId).toBe('c');
  expect(stock).not.toHaveProperty('officeId');
});

test('month, date range, through date and year produce inclusive filters', () => {
  const draft = {
    ...initialFilters(true),
    year: '2024',
    month: '02',
    waitingOnly: false,
    locationId: 'pickup',
  };
  expect(periodQuery(draft, true)).toMatchObject({
    from: '2024-02-01',
    to: '2024-02-29',
    locationId: 'pickup',
    waitingOnly: false,
  });
  expect(periodQuery({ ...draft, mode: 'year' }, true)).toMatchObject({
    from: '2024-01-01',
    to: '2024-12-31',
    monthly: true,
  });
  expect(periodQuery({ ...draft, mode: 'through' }, true)).toMatchObject({
    from: undefined,
    waitingOnly: true,
  });
  expect(invalidPeriod(periodQuery({ ...draft, mode: 'range', to: '' }, false))).toBeTruthy();
  expect(periodQuery({ ...draft, mode: 'day', cashierId: 'u' }, false)).toMatchObject({
    from: draft.to,
    to: draft.to,
    cashierId: 'u',
  });
});
const meta = { generatedAt: '2026-12-01T00:00:00Z', pageSize: 1000 };
test('stock totals span all matching rows and only the report adds a parcel register', () => {
  const data = {
    ...meta,
    kind: 'branch-stock' as const,
    periods: [{ period: '2026-11', received: 1050, waiting: 6 }],
    items: [],
  };
  const stats = stockSections(data, false, true, false);
  expect(stats.count).toBe(1050);
  expect(stats.sections).toHaveLength(1);
  const report = stockSections(data, true, true, true);
  expect(report.count).toBe(6);
  expect(report.sections[0]?.rows).toEqual([['2026-11', '6']]);
  const headers = reportCsvSections(report).at(-1)?.headers;
  expect(headers).toContain('Tracking');
  expect(headers).toContain('Location');
  expect(headers).not.toContain('Office');
});
test('sales totals include all days and Accounts figures are absent without access', () => {
  const scope = operationScope(
    { companyId: 'c', branchId: 'b', sub: 'u', email: 'test@example.com' },
    'shift-sales',
    { from: '2026-11-01', to: '2026-11-02' },
  );
  const periods = salesPeriods(scope, [], []).map((r) => ({
    ...r,
    cash: 123,
    gross: 123,
    sessions: 1,
  }));
  const data = {
    ...meta,
    kind: 'shift-sales' as const,
    periods,
    accountsEnabled: false,
    shifts: [],
    confirmations: [],
    confirmationCount: 0,
  };
  const stats = salesSections(data, false, false);
  expect(stats.summary.find((r) => r.label === 'Cash')?.value).toContain('2.46');
  expect(stats.sections[0]?.headers).not.toContain('Confirmed by Accounts');
  const report = salesSections({ ...data, accountsEnabled: true }, true, false);
  expect(report.sections[0]?.headers).toContain('Confirmed by Accounts');
  expect(reportCsvSections(report).at(-1)?.headers).toContain('Accountant');
});
