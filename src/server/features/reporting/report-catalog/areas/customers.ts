import { sql } from 'drizzle-orm';
import { Payer } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, equalsIf, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

const customerColumns = sql`
  c.id, c.fullname AS "name", c.telephone, c.email, c.customer_type::int AS "customerType",
  c.credit_eligible AS "creditEligible", c.credit_limit_psw::float8 AS "creditLimitPsw",
  c.payment_terms_days AS "paymentTermsDays", ${stamp(sql`c.created_at`)} AS "createdAt"`;

/** Customers are company-wide; the branch parameter does not apply to the list. */
function masterList(scope: CatalogScope) {
  return sql`
    SELECT ${customerColumns}
    FROM customers c
    WHERE c.company_id = ${scope.companyId} AND c.is_deleted = false
    ORDER BY c.fullname, c.id`;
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
