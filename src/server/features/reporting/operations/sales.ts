import { sql, type SQL } from 'drizzle-orm';
import {
  CashConfirmationStatus,
  CashierType,
  Payer,
  PaymentComponent,
  PaymentMethod,
} from '@/db/schemas/enums';
import { branchIs, day, equalsIf, stamp, within } from '../report-catalog/sql';
import {
  returnPayment,
  shiftOutstanding,
  shiftPayment,
  shiftStart,
} from '../repositories/shift-attribution';
import type { OperationScope } from './scope';

const paid = (condition: SQL) =>
  sql`coalesce(sum(gross_amount_psw) FILTER (WHERE ${condition}),0)::float8`;
const method = (value: PaymentMethod) => paid(sql`method = ${value}`);
const responsibility = (type: CashierType, payer: Payer) =>
  paid(sql`cashier_type = ${type} OR (cashier_type = ${CashierType.FULL} AND payer = ${payer})`);
const delivery = (component: PaymentComponent) =>
  paid(sql`cashier_type = ${CashierType.DELIVERY} AND component = ${component}`);

const staff = sql`LEFT JOIN employees e ON e.id = u.employee_id AND e.company_id = u.company_id
  LEFT JOIN departments dep ON dep.id = e.department_id AND dep.company_id = u.company_id`;

// Aggregate payments and parcel balances independently to avoid multiplying split payments.
export function shiftSales(scope: OperationScope) {
  return sql`WITH scoped AS (
    SELECT s.id, s.branch_id, s.cashier_id, s.actual_start_time, s.scheduled_start_time,
      s.actual_end_time, s.status, b.name AS branch, l.name AS location,
      dep.name AS department, u.fullname AS cashier
    FROM cashier_sessions_enhanced s
    JOIN users u ON u.id = s.cashier_id
    JOIN branches b ON b.id = s.branch_id AND b.company_id = u.company_id
    LEFT JOIN locations l ON l.id = u.location_id
    ${staff}
    WHERE u.company_id = ${scope.companyId} ${within(sql`coalesce(s.actual_start_time,s.scheduled_start_time)`, scope)}
      ${branchIs(sql`b.id`, scope)} ${equalsIf(sql`u.location_id`, scope.locationId)}
      ${equalsIf(sql`dep.id`, scope.departmentId)} ${equalsIf(sql`u.id`, scope.cashierId)}
  ), collected AS (
    SELECT cashier_sessions_enhanced.id AS shift_id, count(payments.id)::int AS payments,
        coalesce(sum(gross_amount_psw),0)::float8 AS gross,
        ${responsibility(CashierType.SENDING, Payer.SENDER)} AS sender,
        ${responsibility(CashierType.TOBEPAID, Payer.RECIPIENT)} AS receiver,
        ${delivery(PaymentComponent.DELIVERY_FEE)} AS "deliveryFee",
        ${delivery(PaymentComponent.PRINCIPAL)} AS "deliveryPrincipal",
        ${method(PaymentMethod.CASH)} AS cash, ${method(PaymentMethod.MTN)} AS mtn,
        ${method(PaymentMethod.TELECEL)} AS telecel, ${method(PaymentMethod.AIRTEL)} AS airtel,
        ${method(PaymentMethod.CREDIT)} AS credit
    FROM scoped cashier_sessions_enhanced
    LEFT JOIN (payments LEFT JOIN parcel_return_handovers ON ${returnPayment})
      ON payments.cashier_user_id = cashier_sessions_enhanced.cashier_id
      AND payments.company_id = ${scope.companyId} AND ${shiftPayment}
    GROUP BY cashier_sessions_enhanced.id
  ), balances AS (
    SELECT cashier_sessions_enhanced.id AS session_id,
      sum(parcels.planned_tobepaid_psw)::float8 AS outstanding
    FROM scoped cashier_sessions_enhanced JOIN parcels
      ON parcels.cashier_session_id = cashier_sessions_enhanced.id
      AND parcels.company_id = ${scope.companyId} AND ${shiftOutstanding}
    GROUP BY cashier_sessions_enhanced.id
  )
  SELECT ${day(shiftStart)} AS period, ${stamp(shiftStart)} AS start,
    ${stamp(sql`actual_end_time`)} AS "end", branch, location, department, cashier, status,
    1 AS sessions, tx.payments, tx.gross, tx.sender, tx.receiver, tx."deliveryFee",
    tx."deliveryPrincipal", tx.cash, tx.mtn, tx.telecel, tx.airtel, tx.credit,
    coalesce(tbp.outstanding,0) AS outstanding
  FROM scoped cashier_sessions_enhanced
  JOIN collected tx ON tx.shift_id = cashier_sessions_enhanced.id
  LEFT JOIN balances tbp ON tbp.session_id = cashier_sessions_enhanced.id
  WHERE tx.payments > 0 OR tbp.outstanding > 0
  ORDER BY ${shiftStart}, cashier_sessions_enhanced.id`;
}

export function accountsReceipts(scope: OperationScope) {
  return sql`SELECT ${day(sql`d.confirmation_date`)} AS period, b.name AS branch,
    u.fullname AS cashier, l.name AS location, a.fullname AS accountant,
    d.counted_cash_psw::float8 AS cash, d.counted_mtn_psw::float8 AS mtn,
    d.counted_telecel_psw::float8 AS telecel, d.counted_airtel_psw::float8 AS airtel
    FROM daily_cash_confirmations d
    JOIN branches b ON b.id = d.branch_id AND b.company_id = d.company_id
    LEFT JOIN users u ON u.id = d.cashier_user_id AND u.company_id = d.company_id
    LEFT JOIN users a ON a.id = d.accountant_user_id AND a.company_id = d.company_id
    LEFT JOIN locations l ON l.id = coalesce(d.location_id, u.location_id)
    ${staff}
    WHERE d.company_id = ${scope.companyId} ${within(sql`d.confirmation_date`, scope)}
      AND d.status IN (${CashConfirmationStatus.CONFIRMED}, ${CashConfirmationStatus.POSTED})
      ${branchIs(sql`b.id`, scope)} ${equalsIf(sql`l.id`, scope.locationId)}
      ${equalsIf(sql`dep.id`, scope.departmentId)} ${equalsIf(sql`u.id`, scope.cashierId)}
    ORDER BY d.confirmation_date, d.id`;
}
