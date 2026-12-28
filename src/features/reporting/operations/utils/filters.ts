import type { OperationOptions, OperationQuery } from '@/shared/reporting';
import { toDateInputValue } from '../../reports-center/utils/report-format';
import type { Draft } from '../types';

export function initialFilters(stock: boolean): Draft {
  const date = toDateInputValue(new Date());
  return {
    mode: stock ? 'month' : 'day',
    from: date,
    to: date,
    year: date.slice(0, 4),
    month: date.slice(5, 7),
    waitingOnly: true,
  };
}

export function periodQuery(draft: Draft, stock: boolean): OperationQuery {
  const { mode, year, month, branchId, departmentId, locationId, cashierId, officeId } = draft;
  let { from, to } = draft;
  if (mode === 'year') {
    from = year + '-01-01';
    to = year + '-12-31';
  }
  if (mode === 'month') {
    from = year + '-' + month + '-01';
    to = new Date(Date.UTC(Number(year), Number(month), 0)).toISOString().slice(0, 10);
  }
  if (mode === 'day') from = to;
  return {
    from: mode === 'through' ? undefined : from,
    to,
    monthly: mode === 'year' || undefined,
    branchId,
    departmentId,
    locationId,
    ...(stock ? { officeId, waitingOnly: mode === 'through' || draft.waitingOnly } : { cashierId }),
  };
}

export function invalidPeriod(query: OperationQuery) {
  if (!query.to || query.from === '') return 'Select a complete period.';
  if (
    query.from &&
    (query.from > query.to || Date.parse(query.to) - Date.parse(query.from) >= 366 * 86400000)
  )
    return 'Choose a range of 1 to 366 days.';
  return '';
}

export function filterLabels(
  query: OperationQuery,
  options: OperationOptions,
  stock: boolean,
  branch: string,
  cashier: string,
) {
  const label = (rows: { id: string; name: string }[], id: string | undefined, fallback: string) =>
    rows.find((r) => r.id === id)?.name ?? fallback;
  const period = !query.from
    ? 'Through ' + query.to
    : query.from === query.to
      ? query.to
      : query.from + ' – ' + query.to;
  return [
    { label: stock ? 'Received' : 'Shift start', value: period },
    { label: 'Branch', value: label(options.branches, query.branchId, branch) },
    { label: 'Location', value: label(options.locations, query.locationId, 'All locations') },
    {
      label: 'Department',
      value: label(options.departments, query.departmentId, 'All departments'),
    },
    ...(stock
      ? [
          {
            label: 'Receiving office',
            value: label(options.offices, query.officeId, 'All offices'),
          },
          { label: 'Parcels', value: query.waitingOnly ? 'Awaiting pickup now' : 'All received' },
        ]
      : [{ label: 'Cashier', value: label(options.cashiers, query.cashierId, cashier) }]),
  ];
}
