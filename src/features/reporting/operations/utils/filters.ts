import type { OperationOptions, OperationQuery, TransitKind } from '@/shared/reporting';
import { PARCEL_STATUS_LABELS } from '../../reports-center/utils/report-labels';
import { toDateInputValue } from '../../reports-center/utils/report-format';
import type { Draft } from '../types';

export function initialFilters(parcels: boolean, transit = false): Draft {
  const date = toDateInputValue(new Date());
  return {
    mode: transit ? 'through' : parcels ? 'month' : 'day',
    from: date,
    to: date,
    year: date.slice(0, 4),
    month: date.slice(5, 7),
    waitingOnly: true,
  };
}

export function periodQuery(draft: Draft, parcels: boolean, transit = false): OperationQuery {
  const { mode, year, month, branchId, locationId, cashierId } = draft;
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
    ...(transit ? { otherBranchId: draft.otherBranchId } : {}),
    locationId,
    ...(parcels ? { waitingOnly: mode === 'through' || draft.waitingOnly } : { cashierId }),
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
  parcels: boolean,
  branch: string,
  cashier: string,
  transit?: TransitKind,
) {
  const label = (rows: { id: string; name: string }[], id: string | undefined, fallback: string) =>
    rows.find((r) => r.id === id)?.name ?? fallback;
  const period = !query.from
    ? 'Through ' + query.to
    : query.from === query.to
      ? query.to
      : query.from + ' – ' + query.to;
  if (transit) {
    const primary = label(options.branches, query.branchId, branch);
    const other = label(options.branches, query.otherBranchId, 'All branches');
    const outgoing = transit === 'in-transit-out';
    return [
      { label: 'Dispatched', value: period },
      { label: 'Origin branch', value: outgoing ? primary : other },
      { label: 'Destination branch', value: outgoing ? other : primary },
      {
        label: 'Pickup location',
        value: label(options.locations, query.locationId, 'All locations'),
      },
      { label: 'Parcels', value: query.waitingOnly ? 'Still in transit' : 'All dispatched' },
    ];
  }
  return [
    { label: parcels ? 'Received' : 'Shift start', value: period },
    { label: 'Branch', value: label(options.branches, query.branchId, branch) },
    { label: 'Location', value: label(options.locations, query.locationId, 'All locations') },
    ...(query.byStatus
      ? [
          {
            label: 'Status',
            value:
              query.status === undefined
                ? 'All statuses'
                : (PARCEL_STATUS_LABELS[query.status] ?? String(query.status)),
          },
        ]
      : []),
    ...(parcels
      ? [{ label: 'Parcels', value: query.waitingOnly ? 'Awaiting pickup now' : 'All received' }]
      : [{ label: 'Cashier', value: label(options.cashiers, query.cashierId, cashier) }]),
  ];
}
