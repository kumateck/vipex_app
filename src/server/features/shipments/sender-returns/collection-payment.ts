import { and, eq, sql } from 'drizzle-orm';
import {
  auditLogs,
  cashierSessions,
  CashierType,
  customerCreditTransactions,
  CustomerCreditSourceType,
  CustomerCreditTransactionType,
  parcels,
  Payer,
  PaymentComponent,
  PaymentMethod,
} from '@/db/schemas';
import { Conflict } from '@/server/utils/http-error';
import { assertActiveSessionSvc } from '../../cashiers/service';
import { createPaymentCore } from '../../payments/services/payment-core.service';
import type { DbExecutor } from '../parcel-repositories/parcel-repository.types';

type ReturnParcel = Pick<
  typeof parcels.$inferSelect,
  'id' | 'companyId' | 'sourceId' | 'senderId' | 'chargePsw' | 'method'
>;

export async function getSenderReturnPrincipal(
  parcel: ReturnParcel & { paidPrincipalPsw: number },
  tx: DbExecutor,
) {
  const outstanding = parcel.chargePsw - parcel.paidPrincipalPsw;
  if (outstanding < 0)
    throw Conflict('The original parcel is overpaid. Review its payment records first.');
  if (parcel.method !== PaymentMethod.CREDIT || outstanding === 0) return outstanding;
  const [ledger] = await tx
    .select({
      amount: sql<number>`coalesce(sum(${customerCreditTransactions.signedAmountPsw}), 0)`.mapWith(
        Number,
      ),
    })
    .from(customerCreditTransactions)
    .where(
      and(
        eq(customerCreditTransactions.companyId, parcel.companyId),
        eq(customerCreditTransactions.customerId, parcel.senderId),
        eq(customerCreditTransactions.referenceId, parcel.id),
        eq(customerCreditTransactions.sourceType, CustomerCreditSourceType.PARCEL),
        eq(customerCreditTransactions.transactionType, CustomerCreditTransactionType.CHARGE),
      ),
    );
  if (ledger?.amount !== outstanding)
    throw Conflict('Review the original parcel credit posting before handover.');
  return 0;
}

export async function collectSenderReturnPayment(
  parcel: ReturnParcel,
  cashierUserId: string,
  principalPsw: number,
  returnFeePsw: number,
  tx: DbExecutor,
) {
  const session = await assertActiveSessionSvc({
    cashierId: cashierUserId,
    branchId: parcel.sourceId,
    executor: tx,
  });
  const [active] = await tx
    .select({ id: cashierSessions.id })
    .from(cashierSessions)
    .where(and(eq(cashierSessions.id, session.id), eq(cashierSessions.status, 'ACTIVE')))
    .for('update');
  if (!active)
    throw Conflict('The cashier session closed. Reopen the return in an active session.');
  const common = {
    companyId: parcel.companyId,
    branchId: parcel.sourceId,
    parcelId: parcel.id,
    cashierUserId,
    method: PaymentMethod.CASH,
    cashierType: CashierType.TOBEPAID,
    payer: Payer.SENDER,
  };
  const collect = async (component: PaymentComponent, amountPsw: number, notes: string) => {
    if (!amountPsw) return null;
    const { response } = await createPaymentCore(
      { ...common, component, amountCedis: (amountPsw / 100).toFixed(2), notes },
      tx,
      { senderReturn: true },
    );
    await tx.insert(auditLogs).values({
      companyId: parcel.companyId,
      actorUserId: cashierUserId,
      entityType: 'payment',
      entityId: response.id,
      action: 'PAYMENT_CREATED',
      message: 'Payment collected on return to the original sender',
      metadata: { ...common, component, amountPsw, cashierSessionId: session.id },
    });
    return response.id;
  };
  const principalPaymentId = await collect(
    PaymentComponent.PRINCIPAL,
    principalPsw,
    'RETURN_TO_SENDER_PRINCIPAL',
  );
  const returnPaymentId = await collect(
    PaymentComponent.OTHER,
    returnFeePsw,
    'RETURN_TO_SENDER_CHARGE',
  );
  return { cashierSessionId: session.id, principalPaymentId, returnPaymentId };
}
