import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import {
  branches,
  companies,
  customers,
  parcelReturnHandovers,
  parcels,
  ParcelStatus,
  payments,
  users,
} from '@/db/schemas';
import { Conflict, NotFound } from '@/server/utils/http-error';
import type { SenderReturnReceipt } from '@/shared/shipments/sender-return';

export async function getSenderReturnReceipt(
  scope: { companyId: string; branchId: string },
  parcelId: string,
): Promise<SenderReturnReceipt> {
  const principal = alias(payments, 'return_receipt_principal');
  const fee = alias(payments, 'return_receipt_fee');
  const [row] = await db
    .select({
      bookingCode: parcels.bookingCode,
      trackingCode: parcels.trackingCode,
      receiptReference: parcels.returnTag,
      senderName: sql<string>`coalesce(case when ${parcels.senderId} = ${customers.id}
      then nullif(trim(${parcels.senderNameSnapshot}), '') end, ${customers.fullname})`,
      senderTelephone: parcelBookingPhone('sender', customers.telephone),
      parcelDetails: parcels.parcelDetails,
      companyName: companies.name,
      sourceName: branches.name,
      cashierName: users.fullname,
      collectedAt: parcelReturnHandovers.deliveredAt,
      principalPsw: principal.grossAmountPsw,
      returnFeePsw: fee.grossAmountPsw,
      principalVoidedAt: principal.voidedAt,
      feeVoidedAt: fee.voidedAt,
    })
    .from(parcelReturnHandovers)
    .innerJoin(parcels, eq(parcels.id, parcelReturnHandovers.parcelId))
    .innerJoin(customers, eq(customers.id, parcelReturnHandovers.senderId))
    .innerJoin(companies, eq(companies.id, parcels.companyId))
    .innerJoin(branches, eq(branches.id, parcels.sourceId))
    .innerJoin(users, eq(users.id, parcelReturnHandovers.deliveredBy))
    .leftJoin(
      principal,
      and(
        eq(principal.id, parcelReturnHandovers.principalPaymentId),
        eq(principal.parcelId, parcels.id),
      ),
    )
    .leftJoin(
      fee,
      and(eq(fee.id, parcelReturnHandovers.returnPaymentId), eq(fee.parcelId, parcels.id)),
    )
    .where(
      and(
        eq(parcels.id, parcelId),
        eq(parcels.companyId, scope.companyId),
        eq(parcels.sourceId, scope.branchId),
        eq(parcels.status, ParcelStatus.RETURNED_TO_SENDER),
        eq(parcels.isDeleted, false),
      ),
    );
  if (!row?.collectedAt || !row.receiptReference || !(row.principalPsw || row.returnFeePsw)) {
    throw NotFound('No payment receipt exists for this sender return');
  }
  const { principalVoidedAt, feeVoidedAt, receiptReference, collectedAt, ...receipt } = row;
  if (principalVoidedAt || feeVoidedAt)
    throw Conflict('A payment on this receipt was voided. Review the return payments.');
  return {
    ...receipt,
    receiptReference,
    collectedAt: collectedAt.toISOString(),
    principalPsw: row.principalPsw ?? 0,
    returnFeePsw: row.returnFeePsw ?? 0,
  };
}
