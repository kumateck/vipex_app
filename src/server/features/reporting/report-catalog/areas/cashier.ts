import { sql } from 'drizzle-orm';
import { PaymentMethod } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

/** Payments of a session (through its parcels, as the live Shift Revenue report counts them). */
const collected = (cashOnly: boolean) => sql`(SELECT coalesce(sum(pay.gross_amount_psw), 0)
  FROM payments pay JOIN parcels pp ON pp.id = pay.parcel_id
  WHERE pp.cashier_session_id = s.id AND pay.voided_at IS NULL
  ${cashOnly ? sql`AND pay.method = ${PaymentMethod.CASH}` : sql``})::float8`;

const sessionColumns = sql`
  s.id, u.fullname AS "cashierName", b.name AS "branchName", st.name AS "shiftTypeName",
  s.status, ${stamp(sql`s.scheduled_start_time`)} AS "scheduledStart",
  ${stamp(sql`s.actual_start_time`)} AS "startedAt", ${stamp(sql`s.actual_end_time`)} AS "endedAt",
  s.opening_balance_psw::float8 AS "openingPsw", s.closing_balance_psw::float8 AS "closingPsw",
  ${collected(true)} AS "cashCollectedPsw", ${collected(false)} AS "collectedPsw"`;

const sessionFrom = (scope: CatalogScope) => sql`
  FROM cashier_sessions_enhanced s
  JOIN users u ON u.id = s.cashier_id
  LEFT JOIN branches b ON b.id = s.branch_id
  LEFT JOIN shift_types st ON st.id = s.shift_type_id
  WHERE u.company_id = ${scope.companyId} ${branchIs(sql`s.branch_id`, scope)}`;

/** Shifts still open now, oldest first. */
function openShifts(scope: CatalogScope) {
  return sql`SELECT ${sessionColumns}, floor(extract(epoch FROM (${scope.now.toISOString()}::timestamp
      - coalesce(s.actual_start_time, s.scheduled_start_time))) / 3600)::int AS "hoursOpen"
    ${sessionFrom(scope)} AND s.status = 'ACTIVE'
    ORDER BY coalesce(s.actual_start_time, s.scheduled_start_time), s.id`;
}

/** Shifts closed in the range. */
function closedShifts(scope: CatalogScope) {
  return sql`SELECT ${sessionColumns}
    ${sessionFrom(scope)} AND s.status = 'COMPLETED'
      ${within(sql`coalesce(s.actual_end_time, s.scheduled_end_time)`, scope)}
    ORDER BY coalesce(s.actual_end_time, s.scheduled_end_time), s.id`;
}

/**
 * Closed shifts with the drawer check: expected = opening + the cashier's cash payments at the
 * branch during the shift; variance = counted closing - expected. Values stored at close are used;
 * shifts closed before they were stored are computed the same way here.
 */
function shiftVariance(scope: CatalogScope) {
  const cash = sql`(SELECT coalesce(sum(pay.gross_amount_psw), 0) FROM payments pay
    WHERE pay.cashier_user_id = s.cashier_id AND pay.branch_id = s.branch_id
      AND pay.method = ${PaymentMethod.CASH} AND pay.voided_at IS NULL
      AND pay.received_at >= s.scheduled_start_time
      AND pay.received_at <= coalesce(s.actual_end_time, s.scheduled_end_time))`;
  const expected = sql`coalesce(s.expected_closing_balance_psw,
    coalesce(s.opening_balance_psw, 0) + ${cash})`;
  return sql`SELECT ${sessionColumns},
      ${stamp(sql`s.actual_end_time`)} AS "closedAt",
      (${expected})::float8 AS "expectedPsw",
      (CASE WHEN s.expected_closing_balance_psw IS NOT NULL THEN s.variance_psw
        ELSE coalesce(s.closing_balance_psw, 0) - ${expected} END)::float8 AS "variancePsw"
    ${sessionFrom(scope)} AND s.status = 'COMPLETED'
      ${within(sql`coalesce(s.actual_end_time, s.scheduled_end_time)`, scope)}
    ORDER BY coalesce(s.actual_end_time, s.scheduled_end_time), s.id`;
}

/** Payments received in the range, one row per cashier, method and component. */
function paymentGroups(scope: CatalogScope) {
  return sql`
    SELECT u.fullname AS "cashierName", b.name AS "branchName", pay.method::int AS "method",
      pay.component::int AS "component", count(*)::int AS "payments",
      sum(pay.gross_amount_psw)::float8 AS "amountPsw", sum(pay.tax_total_psw)::float8 AS "taxPsw"
    FROM payments pay
    LEFT JOIN users u ON u.id = pay.cashier_user_id
    LEFT JOIN branches b ON b.id = pay.branch_id
    WHERE pay.company_id = ${scope.companyId} AND pay.voided_at IS NULL
      ${within(sql`pay.received_at`, scope)} ${branchIs(sql`pay.branch_id`, scope)}
    GROUP BY u.fullname, b.name, pay.method, pay.component
    ORDER BY 1, 2, 3, 4`;
}

/** Daily cash confirmations in the range, per method, expected against counted. */
function cashConfirmations(scope: CatalogScope, only: 'all' | 'shortage' | 'overage') {
  return sql`
    SELECT ${stamp(sql`d.confirmation_date`)} AS "date", b.name AS "branchName",
      l.name AS "locationName", cu.fullname AS "cashierName", au.fullname AS "accountantName",
      d.status::int AS "status",
      d.expected_cash_psw::float8 AS "expectedCashPsw", d.counted_cash_psw::float8 AS "countedCashPsw",
      d.expected_mtn_psw::float8 AS "expectedMtnPsw", d.counted_mtn_psw::float8 AS "countedMtnPsw",
      d.expected_telecel_psw::float8 AS "expectedTelecelPsw", d.counted_telecel_psw::float8 AS "countedTelecelPsw",
      d.expected_airtel_psw::float8 AS "expectedAirtelPsw", d.counted_airtel_psw::float8 AS "countedAirtelPsw",
      d.shortage_psw::float8 AS "shortagePsw", d.overage_psw::float8 AS "overagePsw", d.notes
    FROM daily_cash_confirmations d
    LEFT JOIN branches b ON b.id = d.branch_id
    LEFT JOIN locations l ON l.id = d.location_id
    LEFT JOIN users cu ON cu.id = d.cashier_user_id
    LEFT JOIN users au ON au.id = d.accountant_user_id
    WHERE d.company_id = ${scope.companyId} ${within(sql`d.confirmation_date`, scope)}
      ${branchIs(sql`d.branch_id`, scope)}
      ${only === 'shortage' ? sql` AND d.shortage_psw > 0` : only === 'overage' ? sql` AND d.overage_psw > 0` : sql``}
    ORDER BY d.confirmation_date, b.name, d.id`;
}

const report = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
  extra: Partial<CatalogReportDefinition> = {},
): CatalogReportDefinition => ({ key, summary, permission, query, dated: true, ...extra });

export const CASHIER_CATALOG_REPORTS: CatalogReportDefinition[] = [
  report(
    'cashier-open-shifts',
    'Cashier shifts open now',
    PermissionKeys.CanViewReportCashierOpenShifts,
    openShifts,
    { dated: false },
  ),
  report(
    'cashier-closed-shifts',
    'Cashier shifts closed in a date range',
    PermissionKeys.CanViewReportCashierClosedShifts,
    closedShifts,
  ),
  report(
    'cashier-variance',
    'Closed cashier shifts, expected drawer balance against counted',
    PermissionKeys.CanViewReportCashierVariance,
    shiftVariance,
  ),
  report(
    'cashier-summary',
    'Payments per cashier in a date range',
    PermissionKeys.CanViewReportCashierSummary,
    paymentGroups,
  ),
  report(
    'cashier-payment-mix',
    'Payments per method in a date range',
    PermissionKeys.CanViewReportCashierPaymentMix,
    paymentGroups,
  ),
  report(
    'cash-variance',
    'Daily cash confirmations per method, expected against counted',
    PermissionKeys.CanViewReportCashVariance,
    (s) => cashConfirmations(s, 'all'),
    { module: 'accounting' },
  ),
  report(
    'cash-shortage',
    'Daily cash confirmations with a shortage',
    PermissionKeys.CanViewReportCashShortage,
    (s) => cashConfirmations(s, 'shortage'),
    { module: 'accounting' },
  ),
  report(
    'cash-overage',
    'Daily cash confirmations with an overage',
    PermissionKeys.CanViewReportCashOverage,
    (s) => cashConfirmations(s, 'overage'),
    { module: 'accounting' },
  ),
];
