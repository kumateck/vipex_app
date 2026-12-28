import { and, eq, gte, isNull, lte, or, sql } from 'drizzle-orm';
import {
  cashierSessions,
  parcelReturnHandovers,
  parcels,
  payments,
  ParcelStatus,
} from '@/db/schemas';

export const shiftStart = sql<Date>`coalesce(${cashierSessions.actualStartTime}, ${cashierSessions.scheduledStartTime})`;

export const returnPayment = and(
  eq(parcelReturnHandovers.parcelId, payments.parcelId),
  or(
    eq(parcelReturnHandovers.principalPaymentId, payments.id),
    eq(parcelReturnHandovers.returnPaymentId, payments.id),
  ),
);

export const shiftPayment = and(
  eq(payments.branchId, cashierSessions.branchId),
  or(
    eq(parcelReturnHandovers.cashierSessionId, cashierSessions.id),
    and(
      isNull(parcelReturnHandovers.cashierSessionId),
      gte(payments.receivedAt, shiftStart),
      or(
        isNull(cashierSessions.actualEndTime),
        lte(payments.receivedAt, cashierSessions.actualEndTime),
      ),
    ),
  ),
  isNull(payments.voidedAt),
);

export const shiftOutstanding = and(
  eq(parcels.sourceId, cashierSessions.branchId),
  or(isNull(parcels.processedBy), eq(parcels.processedBy, cashierSessions.cashierId)),
  sql`${parcels.status} <> ${ParcelStatus.CREATED}`,
  sql`${parcels.plannedToBePaidPsw} > 0`,
  eq(parcels.isDeleted, false),
);
