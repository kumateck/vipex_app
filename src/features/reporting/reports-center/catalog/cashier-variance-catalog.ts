import { PermissionKeys } from '@/shared/permissions/constants';
import { formatDateTime } from '../utils/report-format';
import { defineCatalogReport } from './catalog.types';
import { countWhere, money, num, section, sum, text, whole } from './catalog-table';

/** A closed shift with its drawer check (server: `areas/cashier.ts`, `shiftVariance`). */
interface ShiftVarianceRow {
  cashierName: string;
  branchName: string | null;
  shiftTypeName: string | null;
  scheduledStart: string | null;
  startedAt: string | null;
  closedAt: string | null;
  openingPsw: number | null;
  closingPsw: number | null;
  expectedPsw: number | null;
  variancePsw: number | null;
}

const at = (value: string | null | undefined) => formatDateTime(value ?? null);
const short = (r: ShiftVarianceRow) => num(r.variancePsw) < 0;
const over = (r: ShiftVarianceRow) => num(r.variancePsw) > 0;

export const CASHIER_VARIANCE_CATALOG = [
  defineCatalogReport<ShiftVarianceRow>({
    key: 'cashier-variance',
    label: 'Cashier Variance',
    description:
      'Closed shifts in the range: expected drawer cash (opening plus cash taken) against the counted closing balance.',
    permission: PermissionKeys.CanViewReportCashierVariance,
    filters: [{ kind: 'branch' }, { kind: 'dateRange' }],
    build: (rows) => ({
      summary: [
        { label: 'Shifts', value: whole(rows.length) },
        { label: 'Short', value: whole(countWhere(rows, short)) },
        { label: 'Over', value: whole(countWhere(rows, over)) },
        {
          label: 'Total shortage',
          value: money(sum(rows, (r) => (short(r) ? -num(r.variancePsw) : 0))),
        },
        {
          label: 'Total overage',
          value: money(sum(rows, (r) => (over(r) ? num(r.variancePsw) : 0))),
        },
        { label: 'Net variance', value: money(sum(rows, (r) => r.variancePsw)) },
      ],
      sections: [
        section(
          'Shift Variance',
          rows,
          [
            ['Cashier', (r) => r.cashierName],
            ['Branch', (r) => text(r.branchName)],
            ['Shift', (r) => text(r.shiftTypeName)],
            ['Started', (r) => at(r.startedAt ?? r.scheduledStart)],
            ['Closed', (r) => at(r.closedAt)],
            ['Opening', (r) => money(r.openingPsw)],
            ['Expected', (r) => money(r.expectedPsw)],
            ['Counted', (r) => money(r.closingPsw)],
            ['Variance', (r) => money(r.variancePsw)],
          ],
          [
            { header: 'Shift', fields: ['Cashier', 'Branch', 'Shift'] },
            { header: 'Time', fields: ['Started', 'Closed'] },
            { header: 'Drawer', fields: ['Opening', 'Expected', 'Counted'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No shifts were closed in the selected range.',
  }),
];
