import { expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels, payments } from '@/db/schemas';
import { createBookingWithParcelsSvc } from '@/server/features/shipments/booking-with-parcels.service';
import { verifyStickerPaymentRecord } from '@/server/features/shipments/parcel-sticker-payment.rules';
import { exemptionBooking } from './customer-charge-exemption-cases';

export function staffPaymentCases() {
  test('Staff can book paid, To Be Paid and exempt parcels together', async () => {
    const input = exemptionBooking(0);
    input.senderId = 'customer-5';
    input.nonIndividualSender = true;
    const standard = input.parcels[0]!;
    input.parcels = [
      { ...standard, senderPaymentCedis: 20 },
      { ...standard, receiverId: 'customer-1', plannedToBePaidCedis: 20 },
      exemptionBooking(5).parcels[0]!,
    ];
    const result = await createBookingWithParcelsSvc(input);
    expect(result.payments).toHaveLength(1);
    for (const [i, ref] of result.parcels.entries()) {
      const [row] = await db.select().from(parcels).where(eq(parcels.id, ref.id));
      const paid = await db.select().from(payments).where(eq(payments.parcelId, ref.id));
      expect(row).toMatchObject({
        chargeExemptCustomerType: i === 2 ? 5 : null,
        relatedStaffId: i === 2 ? 'ama' : null,
        chargePsw: i === 2 ? 0 : 2000,
        plannedToBePaidPsw: i === 1 ? 2000 : 0,
      });
      expect(paid).toHaveLength(i === 0 ? 1 : 0);
      const sticker = verifyStickerPaymentRecord({
        ...row!,
        senderPaidPsw: paid[0]?.grossAmountPsw ?? 0,
        receiverPaidPsw: 0,
        creditPsw: 0,
      });
      expect(sticker.status).toBe(i === 0 ? 'PAID' : i === 1 ? 'TO BE PAID' : 'EXEMPT');
    }
  });

  test('Staff to paying customer rejects zero charge or stale receiving staff', async () => {
    const input = exemptionBooking(5, 'sender');
    await expect(createBookingWithParcelsSvc(input)).rejects.toThrow('at least');
    input.parcels[0]!.chargeCedis = 20;
    await expect(createBookingWithParcelsSvc(input)).rejects.toThrow('only allowed');
  });
}
