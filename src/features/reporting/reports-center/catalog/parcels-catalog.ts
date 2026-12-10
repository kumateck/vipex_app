import { PermissionKeys } from '@/shared/permissions/constants';
import { formatDateTime } from '../utils/report-format';
import { PARCEL_STATUS_LABELS } from '../utils/report-labels';
import { defineCatalogReport } from './catalog.types';
import type { BookingRow, ParcelRow } from './parcels-rows';
import type { CatalogColumn } from './catalog-table';
import {
  countWhere,
  groupRows,
  label,
  money,
  num,
  section,
  sum,
  text,
  whole,
} from './catalog-table';

type Col = CatalogColumn<ParcelRow>;
const at = (value: string | null | undefined) => formatDateTime(value ?? null);
const TRACKING: Col = ['Tracking #', (r) => r.trackingCode];
const BOOKING: Col = ['Booking', (r) => text(r.bookingCode)];
const STATUS: Col = ['Status', (r) => label(PARCEL_STATUS_LABELS, r.status)];
const FROM: Col = ['From', (r) => text(r.sourceName)];
const TO: Col = ['To', (r) => text(r.destinationName)];
const RECEIVER: Col = ['Receiver', (r) => text(r.receiverName)];
const PHONE: Col = ['Receiver Phone', (r) => text(r.receiverPhone)];
const CHARGE: Col = ['Charge', (r) => money(r.chargePsw)];
const PARCEL_GROUP = { header: 'Parcel', fields: ['Tracking #', 'Booking', 'Status'] };
const ROUTE_GROUP = { header: 'Route', fields: ['From', 'To'] };
const RECEIVER_GROUP = { header: 'Receiver', fields: ['Receiver', 'Receiver Phone'] };

const BUCKETS: Array<[string, (days: number) => boolean]> = [
  ['0-3 days', (d) => d < 4],
  ['4-7 days', (d) => d >= 4 && d < 8],
  ['8-14 days', (d) => d >= 8 && d < 15],
  ['15+ days', (d) => d >= 15],
];
const AGE: Col = ['Days Waiting', (r) => whole(r.ageDays)];

const parcelSummary = (rows: ParcelRow[]) => [
  { label: 'Parcels', value: whole(rows.length) },
  { label: 'Charges', value: money(sum(rows, (r) => r.chargePsw)) },
];

function inTransit(rows: ParcelRow[], other: Col) {
  return {
    summary: [
      ...parcelSummary(rows),
      { label: 'Over 48 hours', value: whole(countWhere(rows, (r) => num(r.hoursInTransit) > 48)) },
    ],
    sections: [
      section(
        'In Transit',
        rows,
        [
          TRACKING,
          BOOKING,
          other,
          ['Consignment', (r) => text(r.consignmentCode)],
          ['Dispatched', (r) => at(r.dispatchedAt)],
          ['Hours in Transit', (r) => whole(r.hoursInTransit)],
          RECEIVER,
          CHARGE,
        ],
        [
          { header: 'Parcel', fields: ['Tracking #', 'Booking'] },
          { header: 'Consignment', fields: ['Consignment', 'Dispatched', 'Hours in Transit'] },
        ],
      ),
    ],
  };
}

const BRANCH = (label = 'Destination branch') => ({ kind: 'branch', label }) as const;
const DATES = { kind: 'dateRange' } as const;

export const PARCELS_CATALOG = [
  defineCatalogReport<BookingRow>({
    key: 'parcels-bookings',
    label: 'Booking Register',
    description: 'Bookings made in the range, with parcel count, destinations and charges.',
    permission: PermissionKeys.CanViewReportParcelsBookings,
    filters: [BRANCH('Source branch'), DATES],
    build: (rows) => ({
      summary: [
        { label: 'Bookings', value: whole(rows.length) },
        { label: 'Parcels', value: whole(sum(rows, (r) => r.parcels)) },
        { label: 'Charges', value: money(sum(rows, (r) => r.chargePsw)) },
      ],
      sections: [
        section(
          'Bookings',
          rows,
          [
            ['Booking', (r) => text(r.bookingCode)],
            ['Booked', (r) => at(r.createdAt)],
            ['Branch', (r) => text(r.sourceName)],
            ['Booked By', (r) => text(r.createdByName)],
            ['Sender', (r) => text(r.senderName)],
            ['Parcels', (r) => whole(r.parcels)],
            ['Destinations', (r) => whole(r.destinations)],
            ['Charges', (r) => money(r.chargePsw)],
          ],
          [{ header: 'Booking', fields: ['Booking', 'Booked', 'Branch', 'Booked By'] }],
        ),
      ],
    }),
    emptyMessage: 'No bookings were made in the selected range.',
  }),
  defineCatalogReport<ParcelRow>({
    key: 'parcels-tracking',
    label: 'Parcel Tracking',
    description: 'Each parcel booked in the range with the time it reached every milestone.',
    permission: PermissionKeys.CanViewReportParcelsTracking,
    filters: [BRANCH('Branch (either end)'), DATES],
    build: (rows) => ({
      summary: [
        { label: 'Parcels', value: whole(rows.length) },
        { label: 'Dispatched', value: whole(countWhere(rows, (r) => Boolean(r.dispatchedAt))) },
        { label: 'Received', value: whole(countWhere(rows, (r) => Boolean(r.receivedAt))) },
        { label: 'Delivered', value: whole(countWhere(rows, (r) => Boolean(r.deliveredAt))) },
      ],
      sections: [
        section(
          'Parcel Milestones',
          rows,
          [
            TRACKING,
            STATUS,
            FROM,
            TO,
            ['Booked', (r) => at(r.createdAt)],
            ['Confirmed', (r) => at(r.confirmedAt)],
            ['Consignment', (r) => text(r.consignmentCode)],
            ['Dispatched', (r) => at(r.dispatchedAt)],
            ['Arrived', (r) => at(r.arrivedAt)],
            ['Received', (r) => at(r.receivedAt)],
            ['Delivered', (r) => at(r.deliveredAt)],
          ],
          [
            { header: 'Parcel', fields: ['Tracking #', 'Status'] },
            ROUTE_GROUP,
            { header: 'Origin', fields: ['Booked', 'Confirmed'] },
            { header: 'Transit', fields: ['Consignment', 'Dispatched', 'Arrived'] },
            { header: 'Destination', fields: ['Received', 'Delivered'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No parcels were booked in the selected range.',
  }),
  defineCatalogReport<ParcelRow>({
    key: 'parcels-in-transit-out',
    label: 'In-Transit Outgoing',
    description: 'Parcels that have left the branch and not yet arrived.',
    permission: PermissionKeys.CanViewReportParcelsInTransitOutgoing,
    filters: [BRANCH('Source branch')],
    build: (rows) => inTransit(rows, TO),
    emptyMessage: 'No outgoing parcels are in transit.',
  }),
  defineCatalogReport<ParcelRow>({
    key: 'parcels-in-transit-in',
    label: 'In-Transit Incoming',
    description: 'Parcels on their way to the branch.',
    permission: PermissionKeys.CanViewReportParcelsInTransitIncoming,
    filters: [BRANCH()],
    build: (rows) => inTransit(rows, FROM),
    emptyMessage: 'No incoming parcels are in transit.',
  }),
  defineCatalogReport<ParcelRow>({
    key: 'parcels-failed',
    label: 'Undelivered Parcels',
    description: 'Home deliveries the rider brought back undelivered in the range.',
    permission: PermissionKeys.CanViewReportParcelsFailed,
    filters: [BRANCH(), DATES],
    build: (rows) => ({
      summary: [
        { label: 'Returned deliveries', value: whole(rows.length) },
        { label: 'Riders', value: whole(groupRows(rows, (r) => r.riderName ?? null).length) },
      ],
      sections: [
        section(
          'Returned Deliveries',
          rows,
          [
            TRACKING,
            STATUS,
            TO,
            RECEIVER,
            PHONE,
            ['Address', (r) => text(r.address)],
            ['Rider', (r) => text(r.riderName)],
            ['Assigned', (r) => at(r.assignedAt)],
            ['Returned', (r) => at(r.returnedAt)],
          ],
          [
            { header: 'Parcel', fields: ['Tracking #', 'Status', 'To'] },
            { header: 'Receiver', fields: ['Receiver', 'Receiver Phone', 'Address'] },
            { header: 'Delivery', fields: ['Rider', 'Assigned', 'Returned'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No deliveries were returned in the selected range.',
  }),
  defineCatalogReport<ParcelRow>({
    key: 'parcels-aging',
    label: 'Parcel Aging',
    description: 'Parcels waiting for collection, by days since they were received.',
    permission: PermissionKeys.CanViewReportParcelsAging,
    filters: [BRANCH()],
    build: (rows) => {
      const branches = groupRows(rows, (r) => r.destinationName);
      const bucket = (members: ParcelRow[], test: (d: number) => boolean) =>
        whole(countWhere(members, (r) => test(num(r.ageDays))));
      return {
        summary: [
          { label: 'Waiting', value: whole(rows.length) },
          ...BUCKETS.map(([name, test]) => ({ label: name, value: bucket(rows, test) })),
        ],
        sections: [
          section('Aging by Branch', branches, [
            ['Branch', ([name]) => name],
            ['Waiting', ([, m]) => whole(m.length)],
            ...BUCKETS.map(
              ([name, test]) => [name, ([, m]: [string, ParcelRow[]]) => bucket(m, test)] as const,
            ),
          ]),
          section(
            'Waiting Parcels',
            rows,
            [
              TRACKING,
              BOOKING,
              STATUS,
              TO,
              ['Received', (r) => at(r.receivedAt)],
              AGE,
              RECEIVER,
              PHONE,
            ],
            [PARCEL_GROUP, RECEIVER_GROUP],
          ),
        ],
      };
    },
    emptyMessage: 'No parcels are waiting for collection.',
  }),
  defineCatalogReport<ParcelRow>({
    key: 'parcels-uncollected',
    label: 'Uncollected Parcels',
    description: 'Parcels waiting for collection for 7 days or more, oldest first.',
    permission: PermissionKeys.CanViewReportParcelsUncollected,
    filters: [BRANCH()],
    build: (rows) => ({
      summary: [
        ...parcelSummary(rows),
        { label: 'Oldest', value: rows.length ? `${whole(rows[0]?.ageDays)} days` : '-' },
      ],
      sections: [
        section(
          'Uncollected Parcels',
          rows,
          [
            TRACKING,
            BOOKING,
            STATUS,
            FROM,
            TO,
            ['Received', (r) => at(r.receivedAt)],
            AGE,
            RECEIVER,
            PHONE,
            CHARGE,
          ],
          [PARCEL_GROUP, ROUTE_GROUP, RECEIVER_GROUP],
        ),
      ],
    }),
    emptyMessage: 'No parcels have waited 7 days or more.',
  }),
];
