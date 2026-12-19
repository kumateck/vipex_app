import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import {
  branches,
  parcels,
  payments,
  customerCreditTransactions as credits,
  CustomerCreditSourceType,
  CustomerCreditTransactionType,
  PaymentComponent,
} from '@/db/schemas';
import type { myDailySalesScope } from './scope';

const source = alias(branches, 'sale_source');
const destination = alias(branches, 'sale_destination');

// A payment can cross a shift boundary or have no matching session. Read it once by receipt time.
export function listMyDailySales(scope: ReturnType<typeof myDailySalesScope>) {
  return db
    .select({
      id: payments.id,
      chargeLabel: sql<string | null>`case
        when ${payments.component} = ${PaymentComponent.OTHER} and starts_with(${payments.notes}, 'STORAGE_CHARGE') then 'Storage fee'
        when ${payments.component} = ${PaymentComponent.OTHER} and ${payments.notes} = 'RETURN_TO_SENDER_CHARGE' then 'Return fee'
        when ${payments.component} = ${PaymentComponent.PRINCIPAL} and ${payments.notes} = 'RETURN_TO_SENDER_PRINCIPAL' then 'Return principal'
        end`,
      receiptNo: payments.receiptNo,
      receivedAt: payments.receivedAt,
      voidedAt: payments.voidedAt,
      bookingCode: parcels.bookingCode,
      trackingCode: parcels.trackingCode,
      source: source.name,
      destination: destination.name,
      cashierType: payments.cashierType,
      payer: payments.payer,
      component: payments.component,
      method: payments.method,
      grossAmountPsw: payments.grossAmountPsw,
      netAmountPsw: payments.netAmountPsw,
      taxTotalPsw: payments.taxTotalPsw,
    })
    .from(payments)
    .innerJoin(
      parcels,
      and(eq(parcels.id, payments.parcelId), eq(parcels.companyId, scope.companyId)),
    )
    .leftJoin(source, and(eq(source.id, parcels.sourceId), eq(source.companyId, scope.companyId)))
    .leftJoin(
      destination,
      and(eq(destination.id, parcels.destinationId), eq(destination.companyId, scope.companyId)),
    )
    .where(
      and(
        eq(payments.companyId, scope.companyId),
        eq(payments.branchId, scope.branchId),
        eq(payments.cashierUserId, scope.cashierId),
        gte(payments.receivedAt, scope.start),
        lt(payments.receivedAt, scope.until),
      ),
    );
}

export function listMyParcelCredits(scope: ReturnType<typeof myDailySalesScope>) {
  return db
    .select({
      id: credits.id,
      createdAt: credits.createdAt,
      bookingCode: parcels.bookingCode,
      trackingCode: parcels.trackingCode,
      source: source.name,
      destination: destination.name,
      grossAmountPsw: credits.signedAmountPsw,
    })
    .from(credits)
    .innerJoin(
      parcels,
      and(eq(parcels.id, credits.referenceId), eq(parcels.companyId, scope.companyId)),
    )
    .leftJoin(source, and(eq(source.id, parcels.sourceId), eq(source.companyId, scope.companyId)))
    .leftJoin(
      destination,
      and(eq(destination.id, parcels.destinationId), eq(destination.companyId, scope.companyId)),
    )
    .where(
      and(
        eq(credits.companyId, scope.companyId),
        eq(parcels.sourceId, scope.branchId),
        eq(credits.createdBy, scope.cashierId),
        eq(credits.sourceType, CustomerCreditSourceType.PARCEL),
        eq(credits.transactionType, CustomerCreditTransactionType.CHARGE),
        gte(credits.createdAt, scope.start),
        lt(credits.createdAt, scope.until),
      ),
    );
}
