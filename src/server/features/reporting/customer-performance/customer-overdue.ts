import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { CustomerCreditTransactionType } from '@/db/schemas/enums';
import { effectiveChargeAmountSql } from '@/server/features/customers/credit-settlement/charge-amount';
import { Forbidden } from '@/server/utils/http-error';
import type {
  CustomerOverdueAmounts,
  CustomerOverdueQuery,
  CustomerOverdueReport,
} from '@/shared/reporting';

const amountFields = [
  'overduePsw',
  'bucket1To30Psw',
  'bucket31To60Psw',
  'bucket61To90Psw',
  'bucket91PlusPsw',
] as const;

const agingFilter = {
  all: sql``,
  '1-30': sql`WHERE days_overdue BETWEEN 1 AND 30`,
  '31-60': sql`WHERE days_overdue BETWEEN 31 AND 60`,
  '61-90': sql`WHERE days_overdue BETWEEN 61 AND 90`,
  '91+': sql`WHERE days_overdue > 90`,
};

export async function getCustomerOverdueReport(
  companyId: string | null | undefined,
  query: CustomerOverdueQuery,
  now = new Date(),
): Promise<CustomerOverdueReport> {
  if (!companyId) throw Forbidden('Authenticated user company context is missing');
  const generatedAt = now.toISOString();
  const asOfDate = generatedAt.slice(0, 10);
  const customerSearch = query.customerSearch?.trim() || undefined;
  const source = await db.execute(sql`
    WITH allocations AS (
      SELECT customer_id, charge_transaction_id, SUM(amount_psw) AS allocated
      FROM customer_credit_allocations
      WHERE company_id = ${companyId}
      GROUP BY customer_id, charge_transaction_id
    ), charges AS (
      SELECT cct.customer_id,
        cct.created_at::date + customer.payment_terms_days AS due_date,
        ${effectiveChargeAmountSql()} - COALESCE(allocations.allocated, 0) AS open_amount
      FROM customer_credit_transactions cct
      JOIN customers customer ON customer.id = cct.customer_id
        AND customer.company_id = cct.company_id AND customer.is_deleted = false
      LEFT JOIN allocations ON allocations.charge_transaction_id = cct.id
        AND allocations.customer_id = cct.customer_id
      WHERE cct.company_id = ${companyId}
        AND cct.transaction_type = ${CustomerCreditTransactionType.CHARGE}
        AND cct.signed_amount_psw > 0
        ${
          customerSearch
            ? sql`AND (
          strpos(lower(customer.fullname), lower(${customerSearch})) > 0
          OR strpos(customer.telephone, ${customerSearch}) > 0
        )`
            : sql``
        }
    ), past_due AS (
      SELECT *, ${asOfDate}::date - due_date AS days_overdue
      FROM charges
      WHERE due_date < ${asOfDate}::date AND open_amount > 0
    )
    SELECT customer.id, customer.fullname, customer.telephone,
      to_char(MIN(past_due.due_date), 'YYYY-MM-DD') AS "oldestDueDate",
      SUM(open_amount) AS "overduePsw",
      COALESCE(SUM(open_amount) FILTER (WHERE days_overdue BETWEEN 1 AND 30), 0) AS "bucket1To30Psw",
      COALESCE(SUM(open_amount) FILTER (WHERE days_overdue BETWEEN 31 AND 60), 0) AS "bucket31To60Psw",
      COALESCE(SUM(open_amount) FILTER (WHERE days_overdue BETWEEN 61 AND 90), 0) AS "bucket61To90Psw",
      COALESCE(SUM(open_amount) FILTER (WHERE days_overdue > 90), 0) AS "bucket91PlusPsw"
    FROM past_due
    JOIN customers customer ON customer.id = past_due.customer_id
      AND customer.company_id = ${companyId}
    ${agingFilter[query.band]}
    GROUP BY customer.id, customer.fullname, customer.telephone
    ORDER BY "overduePsw" DESC, customer.fullname, customer.id
  `);

  const summary: CustomerOverdueAmounts = {
    overduePsw: 0,
    bucket1To30Psw: 0,
    bucket31To60Psw: 0,
    bucket61To90Psw: 0,
    bucket91PlusPsw: 0,
  };
  const rows = source.map((row) => {
    const amounts = {} as CustomerOverdueAmounts;
    for (const field of amountFields) {
      amounts[field] = Number(row[field]);
      summary[field] += amounts[field];
    }
    return {
      ...amounts,
      customerId: String(row.id),
      customerName: String(row.fullname),
      telephone: typeof row.telephone === 'string' ? row.telephone : null,
      oldestDueDate: String(row.oldestDueDate),
    };
  });
  return { generatedAt, asOfDate, filters: { ...query, customerSearch }, summary, rows };
}
