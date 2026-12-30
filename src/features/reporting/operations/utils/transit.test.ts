import { expect, test } from 'bun:test';
import { reportCsvSections } from '../../reports-center/utils/report-csv';
import { filterLabels, initialFilters, periodQuery } from './filters';
import { transitSections } from './transit';

test('transit filter labels follow the selected direction and through mode forces open parcels', () => {
  const draft = {
    ...initialFilters(true, true),
    branchId: 'a',
    otherBranchId: 'k',
    locationId: 'l',
    waitingOnly: false,
  };
  const options = {
    branches: [
      { id: 'a', name: 'Accra' },
      { id: 'k', name: 'Kumasi' },
    ],
    locations: [{ id: 'l', name: 'Circle', branchId: 'a' }],
    departments: [],
    offices: [],
    cashiers: [],
  };
  const query = periodQuery(draft, true, true);
  expect(query).toMatchObject({
    from: undefined,
    waitingOnly: true,
    otherBranchId: 'k',
    locationId: 'l',
  });
  const incoming = filterLabels(query, options, true, 'All branches', '', 'in-transit-in');
  expect(incoming.slice(1).map((r) => r.value)).toEqual([
    'Kumasi',
    'Accra',
    'Circle',
    'Still in transit',
  ]);
  const outgoing = filterLabels(
    periodQuery({ ...draft, mode: 'month', locationId: undefined }, true, true),
    options,
    true,
    'All branches',
    '',
    'in-transit-out',
  );
  expect(outgoing.slice(1).map((r) => r.value)).toEqual([
    'Accra',
    'Kumasi',
    'All locations',
    'All dispatched',
  ]);
});

test('transit totals cover all batches and the parcel register appears only in detail', () => {
  const data = {
    kind: 'in-transit-out' as const,
    generatedAt: '',
    pageSize: 1000,
    items: [],
    periods: [
      {
        period: '2026-11',
        dispatched: 1050,
        received: 1000,
        inTransit: 50,
        overdue: 2,
        charges: 700,
      },
    ],
  };
  const stats = transitSections(data, false, true, false);
  expect(stats.count).toBe(1050);
  expect(stats.sections).toHaveLength(1);
  expect(stats.sections[0]?.headers).toContain('Received');
  const detail = transitSections(data, true, true, true);
  expect(detail.count).toBe(50);
  expect(detail.sections[0]?.headers).not.toContain('Received');
  const headers = reportCsvSections(detail).at(-1)?.headers;
  for (const name of [
    'Dispatched',
    'Days in transit',
    'Tracking',
    'Origin',
    'Destination',
    'Pickup location',
    'Current status',
  ])
    expect(headers).toContain(name);
  expect(headers).not.toContain('Office');
});
