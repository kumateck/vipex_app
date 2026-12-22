import { PermissionKeys } from '@/shared/permissions/constants';
import {
  HOME_DELIVERY_STATUS_LABELS,
  type HomeDeliveryStatus,
} from '@/shared/reporting/home-delivery-fees';
import { formatDateTime } from '../utils/report-format';
import { defineCatalogReport } from './catalog.types';
import { groupRows, money, section, sum, text, whole } from './catalog-table';

/** A home delivery handed to the receiver (server: `areas/home-delivery.ts`). */
export interface HomeDeliveryFeeRow {
  status: HomeDeliveryStatus;
  bookingCode: string | null;
  receiverName: string | null;
  receiverPhone: string | null;
  deliveredAt: string | null;
  deliveryFeePsw: number;
  parcelAmountPsw: number;
  totalPsw: number;
  riderName: string | null;
  cashierName: string | null;
}

const statusLabel = (row: HomeDeliveryFeeRow) => HOME_DELIVERY_STATUS_LABELS[row.status] ?? '-';

/** Totals per group, left out when every row is in the same group. */
function totals(
  heading: string,
  header: string,
  rows: HomeDeliveryFeeRow[],
  groupBy: (row: HomeDeliveryFeeRow) => string | null,
) {
  const groups = groupRows(rows, groupBy);
  if (groups.length < 2) return [];
  return [
    section(heading, groups, [
      [header, ([group]) => group],
      ['Deliveries', ([, members]) => whole(members.length)],
      ['Delivery Fees', ([, members]) => money(sum(members, (r) => r.deliveryFeePsw))],
      ['Parcel Amounts', ([, members]) => money(sum(members, (r) => r.parcelAmountPsw))],
      ['Total Amount', ([, members]) => money(sum(members, (r) => r.totalPsw))],
    ]),
  ];
}

export const HOME_DELIVERY_CATALOG = [
  defineCatalogReport<HomeDeliveryFeeRow>({
    key: 'parcels-home-delivery-fees',
    label: 'Home Delivery Fee Charges',
    description: 'Fees charged on home deliveries in the range, completed or awaiting the cashier.',
    permission: PermissionKeys.CanViewReportParcelsHomeDeliveryFees,
    filters: [
      { kind: 'branch', label: 'Destination branch' },
      { kind: 'deliveryStatus' },
      { kind: 'feeCharge' },
      { kind: 'dateRange', presets: true },
    ],
    build: (rows) => ({
      summary: [
        { label: 'Deliveries', value: whole(rows.length) },
        { label: 'Delivery fees', value: money(sum(rows, (r) => r.deliveryFeePsw)) },
        { label: 'Parcel amounts', value: money(sum(rows, (r) => r.parcelAmountPsw)) },
        { label: 'Total amount', value: money(sum(rows, (r) => r.totalPsw)) },
      ],
      sections: [
        ...totals('Totals by Status', 'Status', rows, statusLabel),
        ...totals('Totals by Month', 'Month', rows, (r) => r.deliveredAt?.slice(0, 7) ?? null),
        ...totals('Totals by Day', 'Date', rows, (r) => r.deliveredAt?.slice(0, 10) ?? null),
        section(
          'Home Deliveries',
          rows,
          [
            ['Booking Code', (r) => text(r.bookingCode)],
            ['Receiver', (r) => text(r.receiverName)],
            ['Telephone', (r) => text(r.receiverPhone)],
            ['Delivery Date', (r) => formatDateTime(r.deliveredAt)],
            ['Delivery Fee', (r) => money(r.deliveryFeePsw)],
            ['Parcel Amount', (r) => money(r.parcelAmountPsw)],
            ['Total Amount', (r) => money(r.totalPsw)],
            ['Rider', (r) => text(r.riderName)],
            ['Delivery Cashier', (r) => text(r.cashierName)],
            ['Status', statusLabel],
          ],
          [
            { header: 'Booking', fields: ['Booking Code', 'Status'] },
            { header: 'Receiver', fields: ['Receiver', 'Telephone'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No home deliveries match the selected filters.',
  }),
];
