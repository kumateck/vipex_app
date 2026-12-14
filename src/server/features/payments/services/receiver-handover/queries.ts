import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, desc, eq, lt, isNotNull, or, ilike, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import { customers, locations, parcels, receivingOffices } from '@/db/schemas';
import { NotFound } from '@/server/utils/http-error';
import type {
  PendingReceiverHandoverRow,
  ReceiverHandoverListQuery,
} from '@/shared/shipments/receiver-cashier-signature';
import { handoverNoteProjection } from '../../../shipments/handover-note/projection';
import {
  receivingOfficeJoin,
  receivingOfficeProjection,
} from '../../../shipments/parcel-receiving-office/projection';
import { parcelScope, type Scope } from './scope';

const PAGE_SIZE = 40;
const receiver = alias(customers, 'handover_receiver');
const collector = alias(customers, 'handover_collector');
const sender = alias(customers, 'handover_sender');
const secondReceiver = alias(customers, 'handover_second_receiver');

export async function listReceiverHandovers(
  scope: Scope & ReceiverHandoverListQuery,
): Promise<{ rows: PendingReceiverHandoverRow[]; next: string | null }> {
  const [afterTime, afterId] = scope.after?.split('~') ?? [];
  const activity = sql<string>`coalesce(
    ${parcels.pendingReceiverHandover}->'capture'->>'capturedAt',
    ${parcels.pendingReceiverHandover}->>'requestedAt'
  )`;
  const search = scope.search?.trim().replace(/[\\%_]/g, '\\$&');
  const rows = await db
    .select({
      id: parcels.id,
      handoverId: sql<string>`${parcels.pendingReceiverHandover}->>'id'`,
      bookingCode: parcels.bookingCode,
      callSender: parcels.callSender,
      ...handoverNoteProjection,
      trackingCode: parcels.trackingCode,
      receiverName: sql<string>`coalesce(nullif(btrim(${parcels.receiverNameSnapshot}), ''), ${receiver.fullname}, '')`,
      receiverTelephone: parcelBookingPhone('receiver', receiver.telephone),
      parcelDetails: parcels.parcelDetails,
      pickupLocationName: locations.name,
      ...receivingOfficeProjection,
      receiverId: parcels.receiverId,
      collectorName: sql<string>`${parcels.pendingReceiverHandover}->>'collectorName'`,
      associateName: sql<string>`${parcels.pendingReceiverHandover}->>'associateName'`,
      requestedAt: sql<string>`${parcels.pendingReceiverHandover}->>'requestedAt'`,
      delegation: sql<
        PendingReceiverHandoverRow['delegation']
      >`${parcels.pendingReceiverHandover}->'delegation'`,
      signedAt: sql<string | null>`${parcels.pendingReceiverHandover}->'capture'->>'capturedAt'`,
    })
    .from(parcels)
    .leftJoin(locations, eq(locations.id, parcels.pickupLocationId))
    .leftJoin(receivingOffices, receivingOfficeJoin)
    .leftJoin(receiver, eq(receiver.id, parcels.receiverId))
    .leftJoin(sender, eq(sender.id, parcels.senderId))
    .leftJoin(secondReceiver, eq(secondReceiver.id, parcels.secondReceiverId))
    .leftJoin(collector, sql`${collector.id} = ${parcels.pendingReceiverHandover}->>'collectorId'`)
    .where(
      and(
        parcelScope(scope),
        isNotNull(parcels.pendingReceiverHandover),
        scope.parcelId ? eq(parcels.id, scope.parcelId) : undefined,
        scope.handoverId
          ? sql`${parcels.pendingReceiverHandover}->>'id' = ${scope.handoverId}`
          : undefined,
        afterTime && afterId
          ? or(lt(activity, afterTime), and(eq(activity, afterTime), lt(parcels.id, afterId)))
          : undefined,
        search
          ? or(
              ilike(parcels.trackingCode, `%${search}%`),
              ilike(parcels.bookingCode, `%${search}%`),
              ilike(sql`${parcels.pendingReceiverHandover}->>'collectorName'`, `%${search}%`),
              ilike(
                sql`coalesce(nullif(btrim(${parcels.receiverNameSnapshot}), ''), ${receiver.fullname})`,
                `%${search}%`,
              ),
              ilike(
                sql`coalesce(nullif(btrim(${parcels.senderNameSnapshot}), ''), ${sender.fullname})`,
                `%${search}%`,
              ),
              ilike(
                sql`coalesce(nullif(btrim(${parcels.secondReceiverNameSnapshot}), ''), ${secondReceiver.fullname})`,
                `%${search}%`,
              ),
              ilike(collector.fullname, `%${search}%`),
              ilike(parcelBookingPhone('receiver', receiver.telephone), `%${search}%`),
              ilike(parcelBookingPhone('receiver', receiver.telephone2, 1), `%${search}%`),
              ilike(parcelBookingPhone('secondReceiver', secondReceiver.telephone), `%${search}%`),
              ilike(
                parcelBookingPhone('secondReceiver', secondReceiver.telephone2, 1),
                `%${search}%`,
              ),
              ilike(collector.telephone, `%${search}%`),
              ilike(collector.telephone2, `%${search}%`),
              ilike(parcelBookingPhone('sender', sender.telephone), `%${search}%`),
              ilike(parcelBookingPhone('sender', sender.telephone2, 1), `%${search}%`),
            )
          : undefined,
      ),
    )
    .orderBy(desc(activity), desc(parcels.id))
    .limit(PAGE_SIZE + 1);
  const last = rows[PAGE_SIZE - 1];
  return {
    rows: rows.slice(0, PAGE_SIZE),
    next:
      rows.length > PAGE_SIZE && last ? `${last.signedAt ?? last.requestedAt}~${last.id}` : null,
  };
}

export async function getReceiverHandoverPreview(
  scope: Scope & { parcelId: string; handoverId: string },
) {
  const capture = sql`${parcels.pendingReceiverHandover}->'capture'`;
  const [preview] = await db
    .select({
      signatureImage: sql<string>`${capture}->>'signatureImage'`,
      signedAt: sql<string>`${capture}->>'capturedAt'`,
    })
    .from(parcels)
    .where(
      and(
        parcelScope(scope),
        eq(parcels.id, scope.parcelId),
        sql`${parcels.pendingReceiverHandover}->>'id' = ${scope.handoverId}`,
        sql`${capture} is not null`,
      ),
    );
  if (!preview) throw NotFound('Signed handover not found');
  return preview;
}
