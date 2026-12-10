import { PermissionKeys } from '@/shared/permissions/constants';
import { formatDateTime } from '../utils/report-format';
import { defineCatalogReport } from './catalog.types';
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
import { PAYMENT_COMPONENT_LABELS, PAYMENT_METHOD_LABELS } from './payment-labels';

/** A cashier shift (server: `areas/cashier.ts`, `sessionColumns`). */
interface ShiftRow {
  cashierName: string;
  branchName: string | null;
  shiftTypeName: string | null;
  status: string;
  scheduledStart: string | null;
  startedAt: string | null;
  endedAt: string | null;
  openingPsw: number | null;
  closingPsw: number | null;
  cashCollectedPsw: number;
  collectedPsw: number;
  hoursOpen?: number;
}

/** Payments of one cashier, method and component (server: `paymentGroups`). */
interface PaymentGroupRow {
  cashierName: string | null;
  branchName: string | null;
  method: number;
  component: number;
  payments: number;
  amountPsw: number;
  taxPsw: number;
}

type Col = CatalogColumn<ShiftRow>;
const at = (value: string | null | undefined) => formatDateTime(value ?? null);
const SHIFT: Col[] = [
  ['Cashier', (r) => r.cashierName],
  ['Branch', (r) => text(r.branchName)],
  ['Shift', (r) => text(r.shiftTypeName)],
  ['Started', (r) => at(r.startedAt ?? r.scheduledStart)],
];
const SHIFT_GROUP = { header: 'Shift', fields: ['Cashier', 'Branch', 'Shift'] };
const BALANCES: Col[] = [
  ['Opening', (r) => money(r.openingPsw)],
  ['Cash Collected', (r) => money(r.cashCollectedPsw)],
  ['All Collected', (r) => money(r.collectedPsw)],
  ['Closing', (r) => money(r.closingPsw)],
];
const TIMES = { header: 'Time', fields: ['Started', 'Ended'] };
const BALANCE_GROUP = { header: 'Drawer', fields: ['Opening', 'Closing'] };
const COLLECTED_GROUP = { header: 'Collected', fields: ['All Collected', 'Cash Collected'] };
const BRANCH = { kind: 'branch' } as const;
const DATES = [BRANCH, { kind: 'dateRange' }] as const;
const share = (part: number, total: number) => `${((part / (total || 1)) * 100).toFixed(1)}%`;

function closedShifts(rows: ShiftRow[], heading: string) {
  return {
    summary: [
      { label: 'Shifts', value: whole(rows.length) },
      { label: 'Collected', value: money(sum(rows, (r) => r.collectedPsw)) },
      { label: 'Cash collected', value: money(sum(rows, (r) => r.cashCollectedPsw)) },
      { label: 'Closing balances', value: money(sum(rows, (r) => r.closingPsw)) },
    ],
    sections: [
      section(
        heading,
        rows,
        [...SHIFT, ['Ended', (r) => at(r.endedAt)], ...BALANCES],
        [SHIFT_GROUP, TIMES, BALANCE_GROUP, COLLECTED_GROUP],
      ),
    ],
  };
}

/** Totals per label (cashier or method) from the payment groups. */
function paymentTotals(rows: PaymentGroupRow[], by: string, of: (r: PaymentGroupRow) => string) {
  const total = sum(rows, (r) => r.amountPsw);
  return section(`By ${by}`, groupRows(rows, of), [
    [by, ([name]) => name],
    ['Payments', ([, m]) => whole(sum(m, (r) => r.payments))],
    ['Amount', ([, m]) => money(sum(m, (r) => r.amountPsw))],
    [
      'Share',
      ([, m]) =>
        share(
          sum(m, (r) => r.amountPsw),
          total,
        ),
    ],
  ]);
}

const paymentSummary = (rows: PaymentGroupRow[]) => [
  { label: 'Payments', value: whole(sum(rows, (r) => r.payments)) },
  { label: 'Amount', value: money(sum(rows, (r) => r.amountPsw)) },
  { label: 'Tax', value: money(sum(rows, (r) => r.taxPsw)) },
];
const method = (r: PaymentGroupRow) => label(PAYMENT_METHOD_LABELS, r.method);

export const CASHIER_CATALOG = [
  defineCatalogReport<ShiftRow>({
    key: 'cashier-open-shifts',
    label: 'Open Shifts',
    description: 'Cashier shifts open now, with how long they have run and what they collected.',
    permission: PermissionKeys.CanViewReportCashierOpenShifts,
    filters: [BRANCH],
    build: (rows) => ({
      summary: [
        { label: 'Open shifts', value: whole(rows.length) },
        {
          label: 'Open over 12 hours',
          value: whole(countWhere(rows, (r) => num(r.hoursOpen) > 12)),
        },
        { label: 'Collected so far', value: money(sum(rows, (r) => r.collectedPsw)) },
      ],
      sections: [
        section(
          'Open Shifts',
          rows,
          [
            ...SHIFT,
            ['Hours Open', (r) => whole(r.hoursOpen)],
            ['Opening', (r) => money(r.openingPsw)],
            ['Collected', (r) => money(r.collectedPsw)],
          ],
          [SHIFT_GROUP],
        ),
      ],
    }),
    emptyMessage: 'No cashier shifts are open.',
  }),
  defineCatalogReport<ShiftRow>({
    key: 'cashier-closed-shifts',
    label: 'Closed Shifts',
    description:
      'Cashier shifts closed in the range, with drawer balances and what each collected.',
    permission: PermissionKeys.CanViewReportCashierClosedShifts,
    filters: DATES,
    build: (rows) => closedShifts(rows, 'Closed Shifts'),
    emptyMessage: 'No shifts were closed in the selected range.',
  }),
  defineCatalogReport<PaymentGroupRow>({
    key: 'cashier-summary',
    label: 'Cashier Summary',
    description: 'Payments each cashier received in the range, by method.',
    permission: PermissionKeys.CanViewReportCashierSummary,
    filters: DATES,
    build: (rows) => ({
      summary: [
        ...paymentSummary(rows),
        { label: 'Cashiers', value: whole(groupRows(rows, (r) => r.cashierName).length) },
      ],
      sections: [
        paymentTotals(rows, 'Cashier', (r) => text(r.cashierName)),
        section(
          'Cashier and Method',
          rows,
          [
            ['Cashier', (r) => text(r.cashierName)],
            ['Branch', (r) => text(r.branchName)],
            ['Method', method],
            ['For', (r) => label(PAYMENT_COMPONENT_LABELS, r.component)],
            ['Payments', (r) => whole(r.payments)],
            ['Amount', (r) => money(r.amountPsw)],
            ['Tax', (r) => money(r.taxPsw)],
          ],
          [{ header: 'Cashier', fields: ['Cashier', 'Branch'] }],
        ),
      ],
    }),
    emptyMessage: 'No payments were received in the selected range.',
  }),
  defineCatalogReport<PaymentGroupRow>({
    key: 'cashier-payment-mix',
    label: 'Payment Method Mix',
    description: 'How customers paid in the range: amount and share per method and branch.',
    permission: PermissionKeys.CanViewReportCashierPaymentMix,
    filters: DATES,
    build: (rows) => ({
      summary: paymentSummary(rows),
      sections: [
        paymentTotals(rows, 'Method', method),
        paymentTotals(rows, 'Charge', (r) => label(PAYMENT_COMPONENT_LABELS, r.component)),
        section(
          'Branch and Method',
          groupRows(rows, (r) => `${text(r.branchName)} · ${method(r)}`),
          [
            ['Branch · Method', ([name]) => name],
            ['Payments', ([, m]) => whole(sum(m, (r) => r.payments))],
            ['Amount', ([, m]) => money(sum(m, (r) => r.amountPsw))],
          ],
        ),
      ],
    }),
    emptyMessage: 'No payments were received in the selected range.',
  }),
];
