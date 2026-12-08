import { sql, type SQL } from 'drizzle-orm';
import { Payer, PaymentMethod } from '@/db/schemas/enums';
import type { CustomerPaymentRole } from '@/shared/reporting';

export function attributedCustomerPayments(
  scope: { companyId: string; branchId?: string; role: CustomerPaymentRole },
  dateFilter: SQL,
) {
  const payer = scope.role === 'sender' ? Payer.SENDER : Payer.RECIPIENT;
  return sql`
    SELECT pay.parcel_id, pay.payer, pay.gross_amount_psw, pay.received_at,
      CASE
        WHEN pay.payer = ${Payer.SENDER} THEN parcel.sender_id
        WHEN (parcel.delivery_confirmation_snapshot->'paymentIds') ? pay.id THEN
          COALESCE(parcel.delivery_confirmation_snapshot#>>'{receiverCashierSignature,collectorId}',
            parcel.receiver_id)
        ELSE parcel.receiver_id
      END AS customer_id
    FROM payments pay
    JOIN parcels parcel ON parcel.id = pay.parcel_id AND parcel.company_id = pay.company_id
    WHERE pay.company_id = ${scope.companyId} AND ${dateFilter}
      AND pay.voided_at IS NULL AND pay.method <> ${PaymentMethod.CREDIT}
      AND pay.gross_amount_psw > 0 AND parcel.is_deleted = false
      ${scope.role === 'all' ? sql`AND pay.payer IN (${Payer.SENDER}, ${Payer.RECIPIENT})` : sql`AND pay.payer = ${payer}`}
      ${scope.branchId ? sql`AND pay.branch_id = ${scope.branchId}` : sql``}`;
}

export function paymentDateRange({ from, to }: { from: string; to: string }) {
  return sql`pay.received_at >= ${from}::timestamp
    AND pay.received_at < ${to}::timestamp + INTERVAL '1 day'`;
}
