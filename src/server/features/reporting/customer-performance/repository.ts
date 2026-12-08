import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches } from '@/db/schemas';
import { Payer } from '@/db/schemas/enums';
import type { CustomerPerformanceRow } from '@/shared/reporting';
import type { CustomerPerformanceScope } from './scope';
import { attributedCustomerPayments, paymentDateRange } from './payment-cohort';

export function listCustomerPerformanceBranches(companyId: string, branchId?: string) {
  return db
    .select({ id: branches.id, name: branches.name })
    .from(branches)
    .where(and(eq(branches.companyId, companyId), branchId ? eq(branches.id, branchId) : undefined))
    .orderBy(asc(branches.name), asc(branches.id));
}

export async function getCustomerPerformancePayments(scope: CustomerPerformanceScope) {
  const [result] = await db.execute(sql`
    WITH attributed AS (
      ${attributedCustomerPayments(scope, paymentDateRange(scope))}
    ), totals AS (
      SELECT customer_id,
        COALESCE(SUM(gross_amount_psw) FILTER (WHERE payer = ${Payer.SENDER}), 0) AS sender_paid,
        COALESCE(SUM(gross_amount_psw) FILTER (WHERE payer = ${Payer.RECIPIENT}), 0) AS receiver_paid,
        SUM(gross_amount_psw) AS total_paid,
        COUNT(DISTINCT parcel_id) AS paid_parcels
      FROM attributed
      GROUP BY customer_id
    ), ranked AS (
      SELECT customer.id AS "customerId", customer.fullname AS "customerName", customer.telephone,
        totals.sender_paid AS "senderPaidPsw", totals.receiver_paid AS "receiverPaidPsw",
        totals.total_paid AS "totalPaidPsw", totals.paid_parcels AS "paidParcels"
      FROM totals
      JOIN customers customer ON customer.id = totals.customer_id
        AND customer.company_id = ${scope.companyId}
    ), previous AS (
      SELECT COALESCE(SUM(pay.gross_amount_psw), 0) AS total
      FROM (${attributedCustomerPayments(
        scope,
        paymentDateRange({
          from: scope.previousFrom,
          to: scope.previousTo,
        }),
      )}) pay
      JOIN customers customer ON customer.id = pay.customer_id
        AND customer.company_id = ${scope.companyId}
    )
    SELECT (
      SELECT COALESCE(
        json_agg(ranked ORDER BY "totalPaidPsw" DESC, "customerName", "customerId"), '[]'::json
      ) FROM ranked
    ) AS rows, previous.total AS "previousTotalPaidPsw"
    FROM previous
  `);
  return {
    rows: (result?.rows ?? []) as CustomerPerformanceRow[],
    previousTotalPaidPsw: Number(result?.previousTotalPaidPsw ?? 0),
  };
}
