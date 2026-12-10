import { sql } from 'drizzle-orm';
import { Payer } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, equalsIf, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

const customerColumns = sql`
  c.id, c.fullname AS "name", c.telephone, c.email, c.customer_type::int AS "customerType",
  c.credit_eligible AS "creditEligible", c.credit_limit_psw::float8 AS "creditLimitPsw",
  c.payment_terms_days AS "paymentTermsDays", ${stamp(sql`c.created_at`)} AS "createdAt"`;

/** Latest parcel the customer sent or received, at any branch. */
const lastActivity = sql`greatest(
  (SELECT max(p.created_at) FROM parcels p WHERE p.sender_id = c.id AND p.is_deleted = false),
  (SELECT max(p.created_at) FROM parcels p WHERE p.receiver_id = c.id AND p.is_deleted = false))`;

/** Customers are company-wide; the branch parameter does not apply to the list. */
function masterList(scope: CatalogScope) {
  return sql`
    SELECT ${customerColumns}
    FROM customers c
    WHERE c.company_id = ${scope.companyId} AND c.is_deleted = false
    ORDER BY c.fullname, c.id`;
}

/** Customers with no parcel sent or received in the range, with their last activity. */
function inactive(scope: CatalogScope) {
  const active = (column: string) => sql`EXISTS (SELECT 1 FROM parcels p
    WHERE p.${sql.raw(column)} = c.id AND p.is_deleted = false ${within(sql`p.created_at`, scope)})`;
  return sql`
    SELECT ${customerColumns}, ${stamp(lastActivity)} AS "lastActivityAt"
    FROM customers c
    WHERE c.company_id = ${scope.companyId} AND c.is_deleted = false
      AND c.created_at < ${scope.until!.toISOString()}::timestamp
      AND NOT ${active('sender_id')} AND NOT ${active('receiver_id')}
    ORDER BY ${lastActivity} NULLS FIRST, c.fullname, c.id`;
}

/** Senders ranked by the charges of parcels they sent in the range. */
function topCustomers(scope: CatalogScope) {
  return sql`
    SELECT ${customerColumns}, count(*)::int AS "parcels",
      sum(p.charge_psw)::float8 AS "chargePsw", count(DISTINCT p.destination_id)::int AS "destinations",
      ${stamp(sql`max(p.created_at)`)} AS "lastParcelAt"
    FROM parcels p
    JOIN customers c ON c.id = p.sender_id
    WHERE p.company_id = ${scope.companyId} AND p.is_deleted = false
      ${within(sql`p.created_at`, scope)} ${branchIs(sql`p.source_id`, scope)}
    GROUP BY c.id
    ORDER BY sum(p.charge_psw) DESC, count(*) DESC, c.id`;
}

/** Credit ledger entries (charges, payments, adjustments) in the range. */
function transactions(scope: CatalogScope) {
  return sql`
    SELECT ${stamp(sql`t.created_at`)} AS "createdAt", c.fullname AS "customerName",
      c.telephone, t.transaction_type::int AS "transactionType", t.source_type::int AS "sourceType",
      t.signed_amount_psw::float8 AS "signedAmountPsw", t.notes, u.fullname AS "createdByName",
      p.tracking_code AS "trackingCode"
    FROM customer_credit_transactions t
    JOIN customers c ON c.id = t.customer_id
    LEFT JOIN users u ON u.id = t.created_by
    LEFT JOIN parcels p ON p.id = t.reference_id
    WHERE t.company_id = ${scope.companyId} ${within(sql`t.created_at`, scope)}
      ${equalsIf(sql`t.customer_id`, scope.customerId)}
    ORDER BY t.created_at, t.id`;
}

/** Payments received in the range, matched to the sender or receiver who paid. */
function payments(scope: CatalogScope) {
  return sql`
    SELECT ${stamp(sql`pay.received_at`)} AS "receivedAt", pay.receipt_no AS "receiptNo",
      c.fullname AS "customerName", c.telephone, pay.payer::int AS "payer",
      pay.method::int AS "method", pay.component::int AS "component",
      pay.gross_amount_psw::float8 AS "amountPsw", b.name AS "branchName",
      u.fullname AS "cashierName", p.tracking_code AS "trackingCode"
    FROM payments pay
    JOIN parcels p ON p.id = pay.parcel_id
    JOIN customers c ON c.id = CASE WHEN pay.payer = ${Payer.SENDER} THEN p.sender_id ELSE p.receiver_id END
    LEFT JOIN branches b ON b.id = pay.branch_id
    LEFT JOIN users u ON u.id = pay.cashier_user_id
    WHERE pay.company_id = ${scope.companyId} AND pay.voided_at IS NULL
      ${within(sql`pay.received_at`, scope)} ${branchIs(sql`pay.branch_id`, scope)}
      ${equalsIf(sql`c.id`, scope.customerId)}
    ORDER BY pay.received_at, pay.id`;
}

const customer = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
  dated = true,
): CatalogReportDefinition => ({ key, summary, permission, query, dated });

export const CUSTOMER_CATALOG_REPORTS: CatalogReportDefinition[] = [
  customer(
    'customers-master-list',
    'Customer master list',
    PermissionKeys.CanViewReportCustomersMasterList,
    masterList,
    false,
  ),
  customer(
    'customers-inactive',
    'Customers with no parcels in a date range',
    PermissionKeys.CanViewReportCustomersInactive,
    inactive,
  ),
  customer(
    'customers-top',
    'Senders ranked by charges in a date range',
    PermissionKeys.CanViewReportCustomersTop,
    topCustomers,
  ),
  customer(
    'customers-transactions',
    'Customer credit ledger entries in a date range',
    PermissionKeys.CanViewReportCustomersTransactions,
    transactions,
  ),
  customer(
    'customers-payments',
    'Customer payments received in a date range',
    PermissionKeys.CanViewReportCustomersPayments,
    payments,
  ),
];
