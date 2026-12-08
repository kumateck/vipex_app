import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { BadRequest } from '@/server/utils/http-error';
import type { InactiveCustomerQuery, InactiveCustomersReport } from '@/shared/reporting';
import { attributedCustomerPayments } from './payment-cohort';
import { listCustomerPerformanceBranches } from './repository';
import { dayMs, resolveCustomerPerformanceBranch } from './scope';

type ReportUser = Parameters<typeof resolveCustomerPerformanceBranch>[0];

export async function getInactiveCustomersReport(
  user: ReportUser,
  query: InactiveCustomerQuery,
  now = new Date(),
): Promise<InactiveCustomersReport> {
  const scope = resolveCustomerPerformanceBranch(user, query.branchId);
  const generatedAt = now.toISOString();
  const inactiveDays = Number(query.days);
  const inactiveSince = new Date(now.getTime() - inactiveDays * dayMs).toISOString();
  const [rows, branches] = await Promise.all([
    db.execute(sql`
      WITH last_payments AS (
        SELECT customer_id, MAX(received_at) AS received_at
        FROM (${attributedCustomerPayments(
          { ...scope, role: 'all' },
          sql`pay.received_at <= ${generatedAt}::timestamp`,
        )}) payments
        GROUP BY customer_id
        HAVING MAX(received_at) < ${inactiveSince}::timestamp
      )
      SELECT customer.id, customer.fullname, customer.telephone,
        to_char(last_payments.received_at, 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "lastPaymentAt",
        FLOOR(EXTRACT(EPOCH FROM (${generatedAt}::timestamp - last_payments.received_at)) / 86400) AS days
      FROM last_payments
      JOIN customers customer ON customer.id = last_payments.customer_id
        AND customer.company_id = ${scope.companyId} AND customer.is_deleted = false
      ORDER BY last_payments.received_at, customer.fullname, customer.id
    `),
    scope.branchId ? listCustomerPerformanceBranches(scope.companyId, scope.branchId) : [],
  ]);
  if (scope.branchId && !branches[0]) throw BadRequest('Choose a branch in your company');

  return {
    generatedAt,
    inactiveSince,
    inactiveDays,
    branchName: branches[0]?.name ?? 'All branches',
    rows: rows.map((row) => ({
      customerId: String(row.id),
      customerName: String(row.fullname),
      telephone: typeof row.telephone === 'string' ? row.telephone : null,
      lastPaymentAt: String(row.lastPaymentAt),
      daysSincePayment: Number(row.days),
    })),
  };
}
