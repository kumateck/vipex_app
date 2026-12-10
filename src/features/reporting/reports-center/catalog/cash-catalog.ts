import { PermissionKeys } from '@/shared/permissions/constants';
import { formatDate } from '../utils/report-format';
import { CASH_CONFIRMATION_STATUS_LABELS } from '../utils/report-labels';
import { defineCatalogReport } from './catalog.types';
import type { CatalogColumn } from './catalog-table';
import { groupRows, label, money, num, section, sum, text, whole } from './catalog-table';

/** A daily cash confirmation (server: `areas/cashier.ts`, `cashConfirmations`). */
interface ConfirmationRow {
  date: string | null;
  branchName: string | null;
  locationName: string | null;
  cashierName: string | null;
  accountantName: string | null;
  status: number;
  expectedCashPsw: number;
  countedCashPsw: number;
  expectedMtnPsw: number;
  countedMtnPsw: number;
  expectedTelecelPsw: number;
  countedTelecelPsw: number;
  expectedAirtelPsw: number;
  countedAirtelPsw: number;
  shortagePsw: number;
  overagePsw: number;
  notes: string | null;
}

type Col = CatalogColumn<ConfirmationRow>;
const METHODS: Array<[string, (r: ConfirmationRow) => number, (r: ConfirmationRow) => number]> = [
  ['Cash', (r) => r.expectedCashPsw, (r) => r.countedCashPsw],
  ['MTN', (r) => r.expectedMtnPsw, (r) => r.countedMtnPsw],
  ['Telecel', (r) => r.expectedTelecelPsw, (r) => r.countedTelecelPsw],
  ['AirtelTigo', (r) => r.expectedAirtelPsw, (r) => r.countedAirtelPsw],
];
const signed = (value: number) => (value === 0 ? '-' : `${value > 0 ? '+' : ''}${money(value)}`);
const WHO: Col[] = [
  ['Date', (r) => formatDate(r.date)],
  ['Branch', (r) => text(r.branchName)],
  ['Location', (r) => text(r.locationName)],
  ['Cashier', (r) => text(r.cashierName)],
];
const WHO_GROUP = { header: 'Confirmation', fields: ['Date', 'Branch', 'Location', 'Cashier'] };
const STATUS: Col = ['Status', (r) => label(CASH_CONFIRMATION_STATUS_LABELS, r.status)];
const FILTERS = [{ kind: 'branch' }, { kind: 'dateRange' }] as const;

/** Shortage or overage confirmations, with totals per cashier. */
function exceptions(rows: ConfirmationRow[], name: string, amount: (r: ConfirmationRow) => number) {
  const cashiers = groupRows(rows, (r) => r.cashierName);
  return {
    summary: [
      { label: 'Confirmations', value: whole(rows.length) },
      { label: `Total ${name.toLowerCase()}`, value: money(sum(rows, amount)) },
      { label: 'Cashiers', value: whole(cashiers.length) },
    ],
    sections: [
      section('By Cashier', cashiers, [
        ['Cashier', ([cashier]) => cashier],
        ['Days', ([, m]) => whole(m.length)],
        [name, ([, m]) => money(sum(m, amount))],
      ]),
      section(
        `${name} Days`,
        rows,
        [
          ...WHO,
          ['Accountant', (r) => text(r.accountantName)],
          ['Expected', (r) => money(sum(METHODS, ([, expected]) => expected(r)))],
          ['Counted', (r) => money(sum(METHODS, ([, , counted]) => counted(r)))],
          [name, (r) => money(amount(r))],
          STATUS,
          ['Notes', (r) => text(r.notes)],
        ],
        [WHO_GROUP],
      ),
    ],
  };
}

export const CASH_CATALOG = [
  defineCatalogReport<ConfirmationRow>({
    key: 'cash-variance',
    label: 'Cash Variance',
    description:
      'Daily cash confirmations per payment method: expected, counted and the difference.',
    permission: PermissionKeys.CanViewReportCashVariance,
    filters: FILTERS,
    build: (rows) => ({
      summary: [
        { label: 'Confirmations', value: whole(rows.length) },
        { label: 'Shortage', value: money(sum(rows, (r) => r.shortagePsw)) },
        { label: 'Overage', value: money(sum(rows, (r) => r.overagePsw)) },
      ],
      sections: [
        section('By Method', rows.length ? METHODS : [], [
          ['Method', ([name]) => name],
          ['Expected', ([, expected]) => money(sum(rows, expected))],
          ['Counted', ([, , counted]) => money(sum(rows, counted))],
          [
            'Difference',
            ([, expected, counted]) => signed(sum(rows, counted) - sum(rows, expected)),
          ],
        ]),
        section(
          'Confirmations',
          rows,
          [
            ...WHO,
            ...METHODS.map(
              ([name, expected, counted]) =>
                [
                  `${name} Difference`,
                  (r: ConfirmationRow) => signed(num(counted(r)) - num(expected(r))),
                ] as const,
            ),
            ['Shortage', (r) => money(r.shortagePsw)],
            ['Overage', (r) => money(r.overagePsw)],
            STATUS,
          ],
          [WHO_GROUP, { header: 'Result', fields: ['Shortage', 'Overage', 'Status'] }],
        ),
      ],
    }),
    emptyMessage: 'No cash confirmations were made in the selected range.',
  }),
  defineCatalogReport<ConfirmationRow>({
    key: 'cash-shortage',
    label: 'Cash Shortage',
    description: 'Daily cash confirmations where less was counted than expected.',
    permission: PermissionKeys.CanViewReportCashShortage,
    filters: FILTERS,
    build: (rows) => exceptions(rows, 'Shortage', (r) => r.shortagePsw),
    emptyMessage: 'No confirmation in the selected range had a shortage.',
  }),
  defineCatalogReport<ConfirmationRow>({
    key: 'cash-overage',
    label: 'Cash Overage',
    description: 'Daily cash confirmations where more was counted than expected.',
    permission: PermissionKeys.CanViewReportCashOverage,
    filters: FILTERS,
    build: (rows) => exceptions(rows, 'Overage', (r) => r.overagePsw),
    emptyMessage: 'No confirmation in the selected range had an overage.',
  }),
];
