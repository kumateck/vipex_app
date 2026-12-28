import type { OperationsResult, SalesPeriod, ShiftFigures } from '@/shared/reporting';
import {
  money,
  section,
  sum,
  text,
  whole,
  type CatalogColumn,
} from '../../reports-center/catalog/catalog-table';
import { formatDateTime } from '../../reports-center/utils/report-format';

const breakdown: CatalogColumn<ShiftFigures>[] = [
  ['Gross sales', (r) => money(r.gross)],
  ['Sender', (r) => money(r.sender)],
  ['Receiver', (r) => money(r.receiver)],
  ['Delivery fees', (r) => money(r.deliveryFee)],
  ['Delivery principal', (r) => money(r.deliveryPrincipal)],
  ['Outstanding To Be Paid', (r) => money(r.outstanding)],
];
const methods: CatalogColumn<ShiftFigures>[] = [
  ['Cash', (r) => money(r.cash)],
  ['MTN', (r) => money(r.mtn)],
  ['Telecel', (r) => money(r.telecel)],
  ['AirtelTigo', (r) => money(r.airtel)],
  ['Credit', (r) => money(r.credit)],
];
const accountsValue = (v: number | null) => (v === null ? '—' : money(v));
const total = (rows: SalesPeriod[], key: 'confirmed' | 'unassigned') =>
  rows.some((r) => r[key] !== null) ? money(sum(rows, (r) => r[key])) : '—';

export function salesSections(
  data: Extract<OperationsResult, { kind: 'shift-sales' }>,
  detail: boolean,
  monthly: boolean,
) {
  const { periods, accountsEnabled, shifts, confirmations } = data;
  const count = sum(periods, (r) => r.sessions);
  const unassigned = periods.some((r) => r.unassigned !== null);
  const accountColumns: CatalogColumn<SalesPeriod>[] = [];
  const summary = [
    { label: 'Shifts', value: whole(count) },
    { label: 'Payments', value: whole(sum(periods, (r) => r.payments)) },
    { label: 'Gross sales', value: money(sum(periods, (r) => r.gross)) },
    { label: 'Outstanding To Be Paid', value: money(sum(periods, (r) => r.outstanding)) },
  ];
  if (accountsEnabled) {
    summary.push({ label: 'Confirmed by Accounts', value: total(periods, 'confirmed') });
    accountColumns.push(['Confirmed by Accounts', (r) => accountsValue(r.confirmed)]);
    if (unassigned) {
      summary.push({ label: 'Without cashier', value: total(periods, 'unassigned') });
      accountColumns.push(['Without cashier', (r) => accountsValue(r.unassigned)]);
    }
  }
  summary.push(
    { label: 'Sender sales', value: money(sum(periods, (r) => r.sender)) },
    { label: 'Receiver sales', value: money(sum(periods, (r) => r.receiver)) },
    { label: 'Delivery fees received', value: money(sum(periods, (r) => r.deliveryFee)) },
    {
      label: 'Delivery principal received',
      value: money(sum(periods, (r) => r.deliveryPrincipal)),
    },
    { label: 'Cash', value: money(sum(periods, (r) => r.cash)) },
    { label: 'MTN', value: money(sum(periods, (r) => r.mtn)) },
    { label: 'Telecel', value: money(sum(periods, (r) => r.telecel)) },
    { label: 'AirtelTigo', value: money(sum(periods, (r) => r.airtel)) },
    { label: 'Credit', value: money(sum(periods, (r) => r.credit)) },
  );
  const period: CatalogColumn<SalesPeriod> = [monthly ? 'Month' : 'Date', (r) => r.period];
  const sections = [
    section(
      monthly ? 'Monthly sales' : 'Daily sales',
      periods,
      [period, ['Shifts', (r) => whole(r.sessions)], ...breakdown, ...accountColumns],
      [
        { header: 'Sales by cashier type', fields: ['Sender', 'Receiver'] },
        { header: 'Delivery collections', fields: ['Delivery fees', 'Delivery principal'] },
      ],
    ),
    section('Payment methods', periods, [
      period,
      ['Payments', (r) => whole(r.payments)],
      ...methods,
    ]),
  ];
  if (detail) {
    sections.push(
      section(
        'Sales by shift',
        shifts,
        [
          ['Started', (r) => formatDateTime(r.start)],
          ['Ended', (r) => formatDateTime(r.end)],
          ['Status', (r) => r.status],
          ['Cashier', (r) => r.cashier],
          ['Branch', (r) => r.branch],
          ['Location', (r) => text(r.location)],
          ['Department', (r) => text(r.department)],
          ['Payments', (r) => whole(r.payments)],
          ...breakdown,
        ],
        [
          { header: 'Shift', fields: ['Started', 'Ended', 'Status'] },
          { header: 'Cashier', fields: ['Cashier', 'Department'] },
          { header: 'Place', fields: ['Branch', 'Location'] },
          { header: 'Sales', fields: ['Gross sales', 'Payments', 'Sender', 'Receiver'] },
          { header: 'Delivery', fields: ['Delivery fees', 'Delivery principal'] },
        ],
      ),
    );
    sections.push(
      section('Payment methods by shift', shifts, [
        ['Started', (r) => formatDateTime(r.start)],
        ['Branch', (r) => r.branch],
        ['Cashier', (r) => r.cashier],
        ...methods,
      ]),
    );
    if (accountsEnabled)
      sections.push(
        section(
          'Confirmed and posted payments to Accounts',
          confirmations,
          [
            ['Date', (r) => r.period],
            ['Branch', (r) => r.branch],
            ['Location', (r) => text(r.location)],
            ['Cashier', (r) => r.cashier ?? 'Without cashier'],
            ['Accountant', (r) => text(r.accountant)],
            ['Cash', (r) => money(r.cash)],
            ['MTN', (r) => money(r.mtn)],
            ['Telecel', (r) => money(r.telecel)],
            ['AirtelTigo', (r) => money(r.airtel)],
            ['Counted', (r) => money(r.cash + r.mtn + r.telecel + r.airtel)],
          ],
          [
            { header: 'Place', fields: ['Branch', 'Location'] },
            { header: 'Staff', fields: ['Cashier', 'Accountant'] },
          ],
        ),
      );
  }
  return {
    summary,
    sections,
    count: Math.max(count, data.confirmationCount),
    note: accountsEnabled
      ? 'Sales use the shift start date. Accounts uses the confirmation date. A dash means no confirmation. Branch totals without a cashier are shown separately.'
      : 'Sales use the shift start date. Accounts confirmations require accounting access and the Accounting module.',
  };
}
