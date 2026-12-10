import { PermissionKeys } from '@/shared/permissions/constants';
import { ConsignmentStatus, ParcelInternalTransferStatus } from '@/db/schemas/enums';
import { formatDateTime } from '../utils/report-format';
import { PARCEL_STATUS_LABELS } from '../utils/report-labels';
import { defineCatalogReport } from './catalog.types';
import type { CatalogColumn } from './catalog-table';
import {
  countWhere,
  groupRows,
  label,
  money,
  section,
  sum,
  text,
  whole,
  yesNo,
} from './catalog-table';

const CONSIGNMENT_STATUS_LABELS: Record<number, string> = {
  [ConsignmentStatus.PREPARING]: 'Preparing',
  [ConsignmentStatus.READY]: 'Ready',
  [ConsignmentStatus.IN_TRANSIT]: 'In transit',
  [ConsignmentStatus.DELIVERED]: 'Delivered',
  [ConsignmentStatus.CANCELLED]: 'Cancelled',
  [ConsignmentStatus.DELAYED]: 'Delayed',
};

const TRANSFER_STATUS_LABELS: Record<number, string> = {
  [ParcelInternalTransferStatus.PENDING]: 'Pending',
  [ParcelInternalTransferStatus.ACKNOWLEDGED]: 'Acknowledged',
  [ParcelInternalTransferStatus.CANCELLED]: 'Cancelled',
};

/** A consignment, or one parcel on it (server: `areas/consignments.ts`). */
interface ConsignmentRow {
  code: string;
  status: number;
  consignmentDate: string | null;
  sourceName: string | null;
  destinationName: string | null;
  dispatchedAt: string | null;
  closedWithExceptions: boolean;
  parcels?: number;
  arrived?: number;
  chargePsw: number;
  trackingCode?: string;
  receiverName?: string | null;
  parcelStatus?: number;
  loadedAt?: string | null;
  arrivedAt?: string | null;
}

interface InternalTransferRow {
  referenceNo: string;
  status: number;
  branchName: string | null;
  fromName: string | null;
  toName: string | null;
  parcels: number;
  transferredBy: string | null;
  transferredAt: string | null;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
  cancelReason: string | null;
  createdAt: string | null;
}

type Col = CatalogColumn<ConsignmentRow>;
const at = (value: string | null | undefined) => formatDateTime(value ?? null);
const CODE: Col = ['Consignment', (r) => r.code];
const STATUS: Col = ['Status', (r) => label(CONSIGNMENT_STATUS_LABELS, r.status)];
const DATE: Col = ['Date', (r) => at(r.consignmentDate)];
const FROM: Col = ['From', (r) => text(r.sourceName)];
const TO: Col = ['To', (r) => text(r.destinationName)];
const COUNTS: Col[] = [
  ['Parcels', (r) => whole(r.parcels)],
  ['Arrived', (r) => whole(r.arrived)],
  ['Charges', (r) => money(r.chargePsw)],
];
const CONSIGNMENT_GROUP = { header: 'Consignment', fields: ['Consignment', 'Date', 'Status'] };
const ROUTE_GROUP = { header: 'Route', fields: ['From', 'To'] };
const route = (r: ConsignmentRow) => `${text(r.sourceName)} → ${text(r.destinationName)}`;
const BRANCH_EITHER = { kind: 'branch', label: 'Branch (either end)' } as const;
const DATES = { kind: 'dateRange' } as const;

const consignmentSummary = (rows: ConsignmentRow[]) => [
  { label: 'Consignments', value: whole(rows.length) },
  { label: 'Parcels', value: whole(sum(rows, (r) => r.parcels)) },
  { label: 'Arrived', value: whole(sum(rows, (r) => r.arrived)) },
  { label: 'Charges', value: money(sum(rows, (r) => r.chargePsw)) },
];

export const CONSIGNMENTS_CATALOG = [
  defineCatalogReport<ConsignmentRow>({
    key: 'consignments-manifest',
    label: 'Consignment Manifest',
    description: 'Every parcel on each consignment of the range, with load and arrival times.',
    permission: PermissionKeys.CanViewReportConsignmentsManifest,
    filters: [BRANCH_EITHER, DATES],
    build: (rows) => ({
      summary: [
        { label: 'Consignments', value: whole(groupRows(rows, (r) => r.code).length) },
        { label: 'Parcels', value: whole(rows.length) },
        { label: 'Arrived', value: whole(countWhere(rows, (r) => Boolean(r.arrivedAt))) },
        { label: 'Charges', value: money(sum(rows, (r) => r.chargePsw)) },
      ],
      sections: [
        section(
          'Manifest',
          rows,
          [
            CODE,
            DATE,
            STATUS,
            FROM,
            TO,
            ['Tracking #', (r) => text(r.trackingCode)],
            ['Receiver', (r) => text(r.receiverName)],
            ['Parcel Status', (r) => label(PARCEL_STATUS_LABELS, r.parcelStatus)],
            ['Loaded', (r) => at(r.loadedAt)],
            ['Arrived', (r) => at(r.arrivedAt)],
            ['Charge', (r) => money(r.chargePsw)],
          ],
          [
            CONSIGNMENT_GROUP,
            ROUTE_GROUP,
            { header: 'Parcel', fields: ['Tracking #', 'Receiver', 'Parcel Status'] },
            { header: 'Timing', fields: ['Loaded', 'Arrived'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No consignments were made in the selected range.',
  }),
  defineCatalogReport<ConsignmentRow>({
    key: 'consignments-dispatch',
    label: 'Branch Dispatch Manifest',
    description: 'Consignments the branch dispatched in the range, with parcel counts.',
    permission: PermissionKeys.CanViewReportConsignmentsDispatch,
    filters: [{ kind: 'branch', label: 'Source branch' }, DATES],
    build: (rows) => ({
      summary: consignmentSummary(rows),
      sections: [
        section(
          'Dispatched Consignments',
          rows,
          [
            CODE,
            STATUS,
            TO,
            ['Dispatched', (r) => at(r.dispatchedAt)],
            ...COUNTS,
            ['Closed With Exceptions', (r) => yesNo(r.closedWithExceptions)],
          ],
          [{ header: 'Consignment', fields: ['Consignment', 'Status', 'Dispatched'] }],
        ),
      ],
    }),
    emptyMessage: 'No consignments were dispatched in the selected range.',
  }),
  defineCatalogReport<ConsignmentRow>({
    key: 'consignments-summary',
    label: 'Consignment Summary',
    description: 'Consignments, parcels and charges per route, with each consignment listed.',
    permission: PermissionKeys.CanViewReportConsignmentsSummary,
    filters: [BRANCH_EITHER, DATES],
    build: (rows) => {
      const routes = groupRows(rows, route);
      return {
        summary: consignmentSummary(rows),
        sections: [
          section('Routes', routes, [
            ['Route', ([name]) => name],
            ['Consignments', ([, m]) => whole(m.length)],
            ['Parcels', ([, m]) => whole(sum(m, (r) => r.parcels))],
            ['Arrived', ([, m]) => whole(sum(m, (r) => r.arrived))],
            ['Charges', ([, m]) => money(sum(m, (r) => r.chargePsw))],
          ]),
          section(
            'Consignments',
            rows,
            [CODE, DATE, STATUS, FROM, TO, ...COUNTS],
            [CONSIGNMENT_GROUP, ROUTE_GROUP],
          ),
        ],
      };
    },
    emptyMessage: 'No consignments were made in the selected range.',
  }),
  defineCatalogReport<InternalTransferRow>({
    key: 'transfers-internal',
    label: 'Internal Transfers',
    description: 'Parcel moves between shelves, locations and warehouses inside a branch.',
    permission: PermissionKeys.CanViewReportTransfersInternal,
    filters: [{ kind: 'branch' }, DATES],
    build: (rows) => ({
      summary: [
        { label: 'Transfers', value: whole(rows.length) },
        { label: 'Parcels moved', value: whole(sum(rows, (r) => r.parcels)) },
        {
          label: 'Pending',
          value: whole(countWhere(rows, (r) => r.status === ParcelInternalTransferStatus.PENDING)),
        },
      ],
      sections: [
        section(
          'Transfers',
          rows,
          [
            ['Reference', (r) => r.referenceNo],
            ['Status', (r) => label(TRANSFER_STATUS_LABELS, r.status)],
            ['Branch', (r) => text(r.branchName)],
            ['From', (r) => text(r.fromName)],
            ['To', (r) => text(r.toName)],
            ['Parcels', (r) => whole(r.parcels)],
            ['Transferred By', (r) => text(r.transferredBy)],
            ['Transferred', (r) => at(r.transferredAt ?? r.createdAt)],
            ['Acknowledged By', (r) => text(r.acknowledgedBy)],
            ['Acknowledged', (r) => at(r.acknowledgedAt)],
            ['Cancel Reason', (r) => text(r.cancelReason)],
          ],
          [
            { header: 'Transfer', fields: ['Reference', 'Status', 'Branch'] },
            { header: 'Move', fields: ['From', 'To'] },
            { header: 'Sent', fields: ['Transferred By', 'Transferred'] },
            { header: 'Received', fields: ['Acknowledged By', 'Acknowledged', 'Cancel Reason'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No internal transfers were made in the selected range.',
  }),
];
