import { and, eq, gte, isNull, lte, or, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  cashierSessions,
  customerCreditTransactions,
  parcelReturnHandovers,
  parcels,
  payments,
  CashierType,
  CustomerCreditSourceType,
  CustomerCreditTransactionType,
  ParcelStatus,
  PaymentMethod,
  Payer,
  PaymentComponent,
} from '@/db/schemas';

const returnPaymentJoin = and(
  eq(parcelReturnHandovers.parcelId, payments.parcelId),
  or(
    eq(parcelReturnHandovers.principalPaymentId, payments.id),
    eq(parcelReturnHandovers.returnPaymentId, payments.id),
  ),
);

const receiverSessionAttribution = or(
  eq(parcelReturnHandovers.cashierSessionId, cashierSessions.id),
  and(
    isNull(parcelReturnHandovers.cashierSessionId),
    gte(payments.receivedAt, cashierSessions.scheduledStartTime),
    or(
      isNull(cashierSessions.actualEndTime),
      lte(payments.receivedAt, cashierSessions.actualEndTime),
    ),
  ),
);

export async function getSessionAmountPaidPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.grossAmountPsw}), 0)`,
    })
    .from(payments)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .where(
      and(
        eq(payments.cashierUserId, input.cashierId),
        eq(payments.branchId, cashierSessions.branchId),
        eq(payments.cashierType, CashierType.SENDING),
        gte(payments.receivedAt, cashierSessions.scheduledStartTime),
        or(
          isNull(cashierSessions.actualEndTime),
          lte(payments.receivedAt, cashierSessions.actualEndTime),
        ),
        isNull(payments.voidedAt),
        isNull(payments.momoTransactionId),
      ),
    );

  return Number(row?.total ?? 0);
}

export async function getSessionToBePaidCollectedPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.grossAmountPsw}), 0)`,
    })
    .from(payments)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .leftJoin(parcelReturnHandovers, returnPaymentJoin)
    .where(
      and(
        eq(payments.cashierUserId, input.cashierId),
        eq(payments.branchId, cashierSessions.branchId),
        eq(payments.cashierType, CashierType.TOBEPAID),
        receiverSessionAttribution,
        isNull(payments.voidedAt),
        isNull(payments.momoTransactionId),
      ),
    );

  return Number(row?.total ?? 0);
}

export async function getSessionDeliveryFeeCollectedPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.grossAmountPsw}), 0)`,
    })
    .from(payments)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .where(
      and(
        eq(payments.cashierUserId, input.cashierId),
        eq(payments.branchId, cashierSessions.branchId),
        eq(payments.component, PaymentComponent.DELIVERY_FEE),
        gte(payments.receivedAt, cashierSessions.scheduledStartTime),
        or(
          isNull(cashierSessions.actualEndTime),
          lte(payments.receivedAt, cashierSessions.actualEndTime),
        ),
        isNull(payments.voidedAt),
        isNull(payments.momoTransactionId),
      ),
    );

  return Number(row?.total ?? 0);
}

export async function getSessionDeliveryPrincipalCollectedPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.grossAmountPsw}), 0)`,
    })
    .from(payments)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .where(
      and(
        eq(payments.cashierUserId, input.cashierId),
        eq(payments.branchId, cashierSessions.branchId),
        eq(payments.cashierType, CashierType.DELIVERY),
        eq(payments.component, PaymentComponent.PRINCIPAL),
        gte(payments.receivedAt, cashierSessions.scheduledStartTime),
        or(
          isNull(cashierSessions.actualEndTime),
          lte(payments.receivedAt, cashierSessions.actualEndTime),
        ),
        isNull(payments.voidedAt),
        isNull(payments.momoTransactionId),
      ),
    );

  return Number(row?.total ?? 0);
}

export async function getSessionFullCashierExpectedPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const [senderRow] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.grossAmountPsw}), 0)`,
    })
    .from(payments)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .where(
      and(
        eq(payments.cashierUserId, input.cashierId),
        eq(payments.branchId, cashierSessions.branchId),
        eq(payments.cashierType, CashierType.SENDING),
        gte(payments.receivedAt, cashierSessions.scheduledStartTime),
        or(
          isNull(cashierSessions.actualEndTime),
          lte(payments.receivedAt, cashierSessions.actualEndTime),
        ),
        isNull(payments.voidedAt),
        isNull(payments.momoTransactionId),
      ),
    );

  const [receiverIncomingRow] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.grossAmountPsw}), 0)`,
    })
    .from(payments)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .innerJoin(parcels, eq(parcels.id, payments.parcelId))
    .leftJoin(parcelReturnHandovers, returnPaymentJoin)
    .where(
      and(
        eq(payments.cashierUserId, input.cashierId),
        eq(payments.branchId, cashierSessions.branchId),
        eq(payments.cashierType, CashierType.TOBEPAID),
        or(
          and(
            eq(parcels.destinationId, cashierSessions.branchId),
            sql`${parcels.sourceId} <> ${cashierSessions.branchId}`,
          ),
          and(
            eq(parcels.sourceId, cashierSessions.branchId),
            eq(parcelReturnHandovers.cashierSessionId, cashierSessions.id),
          ),
        ),
        receiverSessionAttribution,
        isNull(payments.voidedAt),
        isNull(payments.momoTransactionId),
      ),
    );

  return Number(senderRow?.total ?? 0) + Number(receiverIncomingRow?.total ?? 0);
}

export async function getSessionToBePaidCreatedPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const senderPrincipalPaidPsw = sql<number>`coalesce((
    select sum(${payments.grossAmountPsw})
    from ${payments}
    where ${payments.parcelId} = ${parcels.id}
      and ${payments.component} = ${PaymentComponent.PRINCIPAL}
      and ${payments.payer} = ${Payer.SENDER}
      and ${payments.voidedAt} is null
  ), 0)`;
  const outstandingPrincipalPsw = sql<number>`case
    when ${parcels.plannedToBePaidPsw} > 0 then ${parcels.plannedToBePaidPsw}
    else greatest(${parcels.chargePsw} - ${senderPrincipalPaidPsw}, 0)
  end`;

  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${outstandingPrincipalPsw}), 0)`,
    })
    .from(parcels)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .where(
      and(
        eq(parcels.cashierSessionId, input.sessionId),
        eq(cashierSessions.cashierId, input.cashierId),
        eq(parcels.sourceId, cashierSessions.branchId),
        sql`${parcels.status} <> ${ParcelStatus.CREATED}`,
        or(isNull(parcels.processedBy), eq(parcels.processedBy, cashierSessions.cashierId)),
        eq(parcels.isDeleted, false),
        sql`${parcels.method} <> ${PaymentMethod.CREDIT}`,
      ),
    );

  return Number(row?.total ?? 0);
}

export async function getSessionCreditCreatedPswRepo(input: {
  sessionId: string;
  cashierId: string;
}): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${customerCreditTransactions.signedAmountPsw}), 0)`,
    })
    .from(customerCreditTransactions)
    .innerJoin(cashierSessions, eq(cashierSessions.id, input.sessionId))
    .where(
      and(
        eq(customerCreditTransactions.createdBy, input.cashierId),
        eq(customerCreditTransactions.sourceType, CustomerCreditSourceType.PARCEL),
        eq(customerCreditTransactions.transactionType, CustomerCreditTransactionType.CHARGE),
        gte(customerCreditTransactions.createdAt, cashierSessions.scheduledStartTime),
        or(
          isNull(cashierSessions.actualEndTime),
          lte(customerCreditTransactions.createdAt, cashierSessions.actualEndTime),
        ),
      ),
    );

  return Number(row?.total ?? 0);
}
