import type { OperationsResult } from '@/shared/reporting';
import { reportText } from '@/shared/reporting';
import { section, sum, text, whole } from '../../reports-center/catalog/catalog-table';
import { formatDateTime } from '../../reports-center/utils/report-format';
import { PARCEL_STATUS_LABELS } from '../../reports-center/utils/report-labels';

export function stockSections(
  data: Extract<OperationsResult, { kind: 'branch-stock' }>,
  detail: boolean,
  monthly: boolean,
  waitingOnly: boolean,
) {
  const { periods, items } = data;
  const received = sum(periods, (r) => r.received);
  const waiting = sum(periods, (r) => r.waiting);
  const summary = [{ label: 'Awaiting pickup now', value: whole(waiting) }];
  if (!waitingOnly) summary.unshift({ label: 'Parcels received', value: whole(received) });
  const sections = [
    section(monthly ? 'Stock by receipt month' : 'Stock by receipt date', periods, [
      [monthly ? 'Month' : 'Date', (r) => r.period],
      ...(!waitingOnly
        ? [['Received', (r: (typeof periods)[number]) => whole(r.received)] as const]
        : []),
      ['Awaiting pickup now', (r) => whole(r.waiting)],
    ]),
  ];
  if (detail)
    sections.push(
      section(
        waitingOnly ? 'Parcels awaiting pickup' : 'Received parcels',
        items,
        [
          ['Received', (r) => formatDateTime(r.received)],
          ['Days since receipt', (r) => whole(r.days)],
          ['Booking', (r) => text(r.booking)],
          ['Tracking', (r) => r.tracking],
          ['Description', (r) => reportText(r.details)],
          ['From', (r) => r.origin],
          ['Branch', (r) => r.branch],
          ['Location', (r) => text(r.location)],
          ['Office', (r) => text(r.office)],
          ['Receiver', (r) => text(r.receiver)],
          ['Current status', (r) => PARCEL_STATUS_LABELS[r.status] ?? String(r.status)],
        ],
        [
          { header: 'Receipt', fields: ['Received', 'Days since receipt'] },
          { header: 'Parcel', fields: ['Booking', 'Tracking', 'Description'] },
          { header: 'Route', fields: ['From', 'Branch'] },
          { header: 'Pickup', fields: ['Location', 'Office'] },
        ],
      ),
    );
  return {
    summary,
    sections,
    count: waitingOnly ? waiting : received,
    note: 'Dates refer to receipt at the destination branch. Awaiting pickup reflects current status, including older parcels still at the branch.',
  };
}
