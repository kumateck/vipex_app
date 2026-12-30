import type { OperationsResult, TransitKind, TransitPeriod } from '@/shared/reporting';
import { reportText } from '@/shared/reporting';
import {
  section,
  sum,
  text,
  money,
  whole,
  type CatalogColumn,
} from '../../reports-center/catalog/catalog-table';
import { formatDateTime } from '../../reports-center/utils/report-format';
import { PARCEL_STATUS_LABELS } from '../../reports-center/utils/report-labels';

export function transitSections(
  data: Extract<OperationsResult, { kind: TransitKind }>,
  detail: boolean,
  monthly: boolean,
  waitingOnly: boolean,
) {
  const { periods, items } = data;
  const dispatched = sum(periods, (r) => r.dispatched);
  const moving = sum(periods, (r) => r.inTransit);
  const summary = [
    { label: 'Still in transit', value: whole(moving) },
    { label: 'In transit over 48 hours', value: whole(sum(periods, (r) => r.overdue)) },
    { label: 'Charges', value: money(sum(periods, (r) => r.charges)) },
  ];
  const columns: CatalogColumn<TransitPeriod>[] = [[monthly ? 'Month' : 'Date', (r) => r.period]];
  if (!waitingOnly) {
    summary.unshift(
      { label: 'Dispatched', value: whole(dispatched) },
      { label: 'Received', value: whole(sum(periods, (r) => r.received)) },
    );
    columns.push(
      ['Dispatched', (r) => whole(r.dispatched)],
      ['Received', (r) => whole(r.received)],
    );
  }
  columns.push(
    ['Still in transit', (r) => whole(r.inTransit)],
    ['Over 48 hours', (r) => whole(r.overdue)],
    ['Charges', (r) => money(r.charges)],
  );
  const sections = [
    section(monthly ? 'Parcels by dispatch month' : 'Parcels by dispatch date', periods, columns),
  ];
  if (detail)
    sections.push(
      section(
        waitingOnly ? 'Parcels still in transit' : 'Dispatched parcels',
        items,
        [
          ['Dispatched', (r) => formatDateTime(r.dispatched)],
          ['Received', (r) => formatDateTime(r.received)],
          ['Days in transit', (r) => whole(r.days)],
          ['Hours in transit', (r) => whole(r.hours)],
          ['Consignment', (r) => text(r.consignment)],
          ['Booking', (r) => text(r.booking)],
          ['Tracking', (r) => r.tracking],
          ['Description', (r) => reportText(r.details)],
          ['Origin', (r) => r.origin],
          ['Destination', (r) => r.branch],
          ['Pickup location', (r) => text(r.location)],
          ['Receiver', (r) => text(r.receiver)],
          ['Current status', (r) => PARCEL_STATUS_LABELS[r.status] ?? String(r.status)],
          ['Charge', (r) => money(r.charge)],
        ],
        [
          { header: 'Dates', fields: ['Dispatched', 'Received'] },
          { header: 'Transit time', fields: ['Days in transit', 'Hours in transit'] },
          { header: 'References', fields: ['Consignment', 'Booking', 'Tracking'] },
          { header: 'Route', fields: ['Origin', 'Destination', 'Pickup location'] },
        ],
      ),
    );
  return {
    summary,
    sections,
    count: waitingOnly ? moving : dispatched,
    note: 'Grouped by dispatch date. Transit time ends at receipt. Still in transit reflects current status.',
  };
}
