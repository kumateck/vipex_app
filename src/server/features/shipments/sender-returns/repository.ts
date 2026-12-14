import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, asc, count, desc, eq, ilike, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import {
  branches,
  customers,
  parcelReturnHandovers,
  parcels,
  payments,
  ParcelStatus,
  PaymentComponent,
  PaymentMethod,
} from '@/db/schemas';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';
import { isChargeExemptCustomerType } from '@/shared/customers/customer-types';
import { buildPaginationMeta } from '@/server/utils/pagination';

export const paidPrincipal = sql<number>`coalesce((
  select sum(${payments.grossAmountPsw}) from ${payments}
  where ${payments.parcelId} = ${sql.identifier('parcels')}.${sql.identifier('id')} and ${payments.voidedAt} is null
    and ${payments.component} = ${PaymentComponent.PRINCIPAL}
), 0)`;
const outstandingPrincipal = sql<number>`case when ${parcels.method} = ${PaymentMethod.CREDIT}
  then 0 else greatest(${parcels.chargePsw} - ${paidPrincipal}, 0) end`;
const amountDue = sql<number>`${outstandingPrincipal} + ${parcels.returnChargePsw}`;

export async function listSenderReturns(input: {
  companyId: string;
  branchId: string;
  view: SenderReturnView;
  page: number;
  search?: string;
}) {
  const { page, view, search } = input;
  const pageSize = 20;
  const source = alias(branches, 'return_source');
  const destination = alias(branches, 'return_destination');
  const senderName = sql<string>`coalesce(nullif(trim(${parcels.senderNameSnapshot}), ''), ${customers.fullname})`;
  const term = search?.trim();
  const completed = view === 'history' || view === 'cashier-history';
  const status = completed ? ParcelStatus.RETURNED_TO_SENDER : ParcelStatus.RETURN_TO_SOURCE;
  const scope = and(
    eq(parcels.companyId, input.companyId),
    eq(parcels.sourceId, input.branchId),
    eq(parcels.isDeleted, false),
    eq(parcels.status, status),
    isNotNull(parcels.returnTag),
    view === 'incoming'
      ? isNull(parcelReturnHandovers.arrivedAt)
      : isNotNull(parcelReturnHandovers.arrivedAt),
    completed
      ? isNotNull(parcelReturnHandovers.deliveredAt)
      : isNull(parcelReturnHandovers.deliveredAt),
    view === 'cashier-history' ? isNotNull(parcelReturnHandovers.cashierSessionId) : undefined,
    view === 'pickup' ? sql`${amountDue} = 0` : undefined,
    view === 'cashier' ? sql`${amountDue} > 0` : undefined,
    term
      ? or(
          ...[
            parcels.bookingCode,
            parcels.trackingCode,
            parcels.returnTag,
            senderName,
            parcelBookingPhone('sender', customers.telephone),
          ].map((field) => ilike(field, `%${term.replace(/[\\%_]/g, '\\$&')}%`)),
        )
      : undefined,
  );
  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: parcels.id,
        bookingCode: parcels.bookingCode,
        trackingCode: parcels.trackingCode,
        returnTag: parcels.returnTag,
        senderId: parcels.senderId,
        senderName,
        senderTelephone: parcelBookingPhone('sender', customers.telephone),
        sourceName: source.name,
        destinationName: destination.name,
        parcelDetails: parcels.parcelDetails,
        arrivedAt: parcelReturnHandovers.arrivedAt,
        deliveredAt: parcelReturnHandovers.deliveredAt,
        principalPsw: outstandingPrincipal.mapWith(Number),
        returnFeePsw: parcels.returnChargePsw,
        chargeExemptCustomerType: parcels.chargeExemptCustomerType,
      })
      .from(parcels)
      .innerJoin(customers, eq(customers.id, parcels.senderId))
      .innerJoin(source, eq(source.id, parcels.sourceId))
      .innerJoin(destination, eq(destination.id, parcels.destinationId))
      .leftJoin(parcelReturnHandovers, eq(parcelReturnHandovers.parcelId, parcels.id))
      .where(scope)
      .orderBy(
        completed ? desc(parcelReturnHandovers.deliveredAt) : asc(parcels.updatedAt),
        asc(parcels.id),
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: count() })
      .from(parcels)
      .innerJoin(customers, eq(customers.id, parcels.senderId))
      .leftJoin(parcelReturnHandovers, eq(parcelReturnHandovers.parcelId, parcels.id))
      .where(scope),
  ]);
  const data: SenderReturnRow[] = rows.map(({ chargeExemptCustomerType, ...row }) => ({
    ...row,
    isReturnChargeExempt: isChargeExemptCustomerType(chargeExemptCustomerType),
    returnTag: row.returnTag!,
    arrivedAt: row.arrivedAt?.toISOString() ?? null,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
  }));
  return { data, meta: buildPaginationMeta({ totalRecords: total?.total ?? 0, page, pageSize }) };
}
