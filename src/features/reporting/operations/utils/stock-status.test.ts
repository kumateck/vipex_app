import { expect, test } from 'bun:test';
import { reportCsvSections } from '../../reports-center/utils/report-csv';
import { filterLabels, initialFilters } from './filters';
import { stockSections } from './stock';
import { stockStatusOptions, stockStatusChange, stockStatusQuery } from './stock-status';

test('stock status includes zero and clears incompatible choices for pickup', () => {
  expect(stockStatusOptions(false)).toHaveLength(21);
  expect(stockStatusOptions(true).map((row) => row.id)).toEqual(['3', '4', '5']);
  const draft = { ...initialFilters(true), waitingOnly: false, status: 0 };
  expect(stockStatusChange(draft, { waitingOnly: true })).toEqual({
    waitingOnly: true,
    status: undefined,
  });
  expect(stockStatusChange({ ...draft, status: 5 }, { waitingOnly: true })).toEqual({
    waitingOnly: true,
  });
  const labels = filterLabels(
    { to: draft.to, ...stockStatusQuery(draft) },
    { branches: [], locations: [], departments: [], offices: [], cashiers: [] },
    true,
    'All branches',
    '',
  );
  expect(labels).toContainEqual({ label: 'Status', value: 'Created' });
});
test('status totals precede the register and cover all batches in the CSV', () => {
  const report = stockSections(
    {
      kind: 'branch-stock',
      generatedAt: '',
      pageSize: 1000,
      items: [],
      periods: [{ period: '2026-11', received: 1100, waiting: 0 }],
      statuses: [{ status: 6, count: 1100 }],
    },
    true,
    true,
    false,
  );
  expect(report.count).toBe(1100);
  expect(report.sections[0]?.rows[0]).toEqual(['Delivered by office', (1100).toLocaleString()]);
  expect(reportCsvSections(report)[1]?.headers).toContain('Current status');
});
