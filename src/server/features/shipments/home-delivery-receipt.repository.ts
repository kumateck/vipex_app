import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import { branches, customers, parcels } from '@/db/schemas';

export async function getHomeDeliveryReceiptContactsRepo(parcelId: string) {
  const sender = alias(customers, 'receipt_sender');
  const receiver = alias(customers, 'receipt_receiver');
  const destination = alias(branches, 'receipt_destination');
  const [row] = await db
    .select({
      senderName: parcels.senderNameSnapshot,
      senderPhone: parcelBookingPhone('sender', sender.telephone),
      senderPhone2: parcelBookingPhone('sender', sender.telephone2, 1),
      receiverName: parcels.receiverNameSnapshot,
      receiverPhone: parcelBookingPhone('receiver', receiver.telephone),
      receiverPhone2: parcelBookingPhone('receiver', receiver.telephone2, 1),
      destinationName: destination.name,
    })
    .from(parcels)
    .leftJoin(sender, eq(sender.id, parcels.senderId))
    .leftJoin(receiver, eq(receiver.id, parcels.receiverId))
    .leftJoin(destination, eq(destination.id, parcels.destinationId))
    .where(eq(parcels.id, parcelId))
    .limit(1);
  return row;
}
