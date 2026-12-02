import { assertBookingExemptionsUnchanged, resolveReceivingStaff } from './charge-exemption';
import {
  assertBookingLocationCapabilitiesRepo,
  resolveReceivingPickupLocationsRepo,
} from '../locations';
import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  bookings,
  parcels,
  payments,
  customerCreditTransactions,
  PaymentComponent,
  Payer,
  CashierType,
  PaymentMethod,
  CustomerCreditSourceType,
  CustomerCreditTransactionType,
} from '@/db/schemas';
import { sanitizeString } from '@/lib/utils';
import { generateTrackingCode } from '@/server/utils/codegen';
import { createId } from '@paralleldrive/cuid2';
import {
  beginBookingRequest,
  createBookingReferenceIssuer,
  finishBookingRequest,
  type BookingRequest,
} from '../booking-references';
import { assertParcelChargeAgentsRepo } from './parcel-charge-agents.repository';

export type CreatedParcelRef = {
  id: string;
  trackingCode: string;
  bookingCode: string;
  chargeExemptCustomerType?: number | null;
  relatedStaffNameSnapshot?: string | null;
};
export type CreatedPaymentRef = { id: string };

export type CreateBookingWithParcelsInput = {
  // booking header
  senderId: string;
  nonIndividualSender?: boolean;
  companyId: string;
  sourceId: string;
  sourceLocationId?: string | null;
  status: number;
  createdBy: string;
  cashierSessionId?: string | null;
  request?: BookingRequest;
  requestRequiredForNewReferences?: boolean;

  // parcels to create
  // bookingCode?: string | null; // if absent, will be generated once and applied to all parcels
  parcels: Array<{
    destinationId: string;
    pickupLocationId?: string | null;
    receiverId: string;
    senderNameSnapshot?: string;
    receiverNameSnapshot?: string;
    status: number; // initial parcel status
    parcelDetails: string;
    parcelContent: string;
    parcelValuePsw?: number; // pre-converted pesewas; optional
    chargePsw?: number; // pre-converted pesewas; optional
    plannedToBePaidPsw?: number; // pre-converted pesewas; optional
    method: PaymentMethod; // the method captured for this parcel context
    trackingCode?: string | null; // if absent, will be generated
    // optional sender payment at booking-time (component=PRINCIPAL)
    senderPaymentPsw?: number; // pesewas, optional
    senderPaymentMethod?: PaymentMethod; // fallback to parcel.method if not provided
    cashierUserId: string; // sending cashier user id for this parcel
    chargeAgentUserId?: string | null;
    chargeExemptCustomerType?: number | null;
    relatedStaffId?: string | null;
    processedBy?: string | null;
    branchId: string; // branch taking the cash
    homeDeliveryRequested?: boolean;
    callSender?: boolean; // sender must be called before parcel is given to receiver
  }>;
};

export type CreateBookingWithParcelsOutput = {
  bookingId: string;
  bookingCode?: string;
  parcels: CreatedParcelRef[];
  payments: CreatedPaymentRef[];
};

export type FinalizeBooking = (
  booking: CreateBookingWithParcelsOutput,
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
) => Promise<void>;

function getErrorCode(error: unknown, depth = 0): string | undefined {
  if (!error || typeof error !== 'object' || depth > 6) return undefined;
  const err = error as { code?: unknown; cause?: unknown };
  if (typeof err.code === 'string' && err.code.length > 0) return err.code;
  return getErrorCode(err.cause, depth + 1);
}

async function isTrackingTaken(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  companyId: string,
  code: string,
): Promise<boolean> {
  const [row] = await tx
    .select({ id: parcels.id })
    .from(parcels)
    .where(sql`${parcels.companyId} = ${companyId} AND ${parcels.trackingCode} = ${code}`)
    .limit(1);
  return !!row;
}

async function createUniqueTrackingCode(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  companyId: string,
  maxAttempts = 6,
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const code = generateTrackingCode();
    const taken = await isTrackingTaken(tx, companyId, code);
    if (!taken) return code;
  }
  // Fallback: append a tiny suffix if collisions persist (extremely unlikely)
  return `${generateTrackingCode()}X`;
}

export async function createBookingWithParcelsAndPaymentsRepo(
  input: CreateBookingWithParcelsInput,
  taxComputer: (principalPsw: number) => {
    principal: number;
    net: number;
    vat: number;
    getfund: number;
    nhil: number;
    covid: number;
    totalTax: number;
  },
  finalize?: FinalizeBooking,
): Promise<CreateBookingWithParcelsOutput & { replayed?: boolean }> {
  return db.transaction(async (tx) => {
    const replay = input.request ? await beginBookingRequest(tx, input.request) : null;
    if (replay) return { ...replay, replayed: true };
    await assertBookingExemptionsUnchanged(input, tx);
    await assertBookingLocationCapabilitiesRepo(input, tx);
    const resolvedParcels = await resolveReceivingPickupLocationsRepo(
      input.companyId,
      input.parcels,
      tx,
    );
    await assertParcelChargeAgentsRepo(input, tx);
    const bookingCreatedAt = new Date();
    const issueReference = await createBookingReferenceIssuer(
      tx,
      input,
      bookingCreatedAt,
      input.requestRequiredForNewReferences && !input.request,
    );

    const [b] = await tx
      .insert(bookings)
      .values({
        companyId: input.companyId,
        sourceId: input.sourceId,
        createdBy: input.createdBy,
        cashierSessionId: input.cashierSessionId ?? null,
        createdAt: bookingCreatedAt,
      })
      .returning({ id: bookings?.id });

    const createdParcels: CreatedParcelRef[] = [];
    const createdPayments: CreatedPaymentRef[] = [];

    for (const p of resolvedParcels) {
      const relatedStaff = await resolveReceivingStaff(input.companyId, p, tx);
      const tracking = await createUniqueTrackingCode(tx, input.companyId);

      const id = createId();
      const code = await issueReference(id);

      const baseParcelInsert = {
        id,
        companyId: input.companyId,
        sourceId: input.sourceId,
        destinationId: p.destinationId,
        pickupLocationId: p.pickupLocationId ?? null,
        bookingId: sanitizeString(b?.id),
        bookingCode: code,
        trackingCode: tracking,
        senderId: input.senderId,
        receiverId: p.receiverId,
        senderNameSnapshot: p.senderNameSnapshot,
        receiverNameSnapshot: p.receiverNameSnapshot,
        status: p.status,
        parcelDetails: p.parcelDetails,
        parcelContent: p.parcelContent,
        parcelValuePsw: p.parcelValuePsw ?? 0,
        chargeExemptCustomerType: p.chargeExemptCustomerType ?? null,
        ...relatedStaff,
        chargePsw: p.chargePsw ?? 0,
        plannedToBePaidPsw: p.plannedToBePaidPsw ?? 0,
        method: p.method,
        callSender: p.callSender ?? false,
        homeDeliveryRequested: p.homeDeliveryRequested ?? false,
        createdBy: input.createdBy,
        chargeAgentUserId: p.chargeAgentUserId ?? null,
        processedBy: p.processedBy ?? null,
        cashierSessionId: input.cashierSessionId ?? null,
      };

      let parcelRow: { id: string; trackingCode: string } | undefined;

      try {
        [parcelRow] = await tx
          .insert(parcels)
          .values({
            ...baseParcelInsert,
            sourceLocationId: input.sourceLocationId ?? null,
          })
          .returning({ id: parcels.id, trackingCode: parcels.trackingCode });
      } catch (error) {
        if (getErrorCode(error) !== '42703') throw error;

        [parcelRow] = await tx
          .insert(parcels)
          .values(baseParcelInsert)
          .returning({ id: parcels.id, trackingCode: parcels.trackingCode });
      }

      createdParcels.push({
        id: sanitizeString(parcelRow?.id),
        trackingCode: sanitizeString(parcelRow?.trackingCode),
        bookingCode: code,
        chargeExemptCustomerType: p.chargeExemptCustomerType ?? null,
        relatedStaffNameSnapshot: relatedStaff.relatedStaffNameSnapshot,
      });

      if (p.senderPaymentPsw && p.senderPaymentPsw > 0) {
        const tax = taxComputer(p.senderPaymentPsw);
        const [pay] = await tx
          .insert(payments)
          .values({
            companyId: input.companyId,
            branchId: p.branchId,
            parcelId: sanitizeString(parcelRow?.id),
            component: PaymentComponent.PRINCIPAL,
            payer: Payer.SENDER,
            cashierType: CashierType.SENDING,
            method: p.senderPaymentMethod ?? p.method,
            cashierUserId: p.cashierUserId,
            grossAmountPsw: tax.principal,
            netAmountPsw: tax.net,
            vatPsw: tax.vat,
            getfundPsw: tax.getfund,
            nhilPsw: tax.nhil,
            covidPsw: tax.covid,
            taxTotalPsw: tax.totalTax,
            receivedAt: new Date(),
            notes: null,
            receiptNo: null,
          })
          .returning({ id: payments.id });
        createdPayments.push({ id: sanitizeString(pay?.id) });
      }

      const shouldPostSenderCredit =
        p.method === PaymentMethod.CREDIT &&
        (!p.senderPaymentPsw || p.senderPaymentPsw <= 0) &&
        (p.plannedToBePaidPsw ?? 0) <= 0 &&
        (p.chargePsw ?? 0) > 0;

      if (shouldPostSenderCredit) {
        await tx.insert(customerCreditTransactions).values({
          companyId: input.companyId,
          customerId: input.senderId,
          sourceType: CustomerCreditSourceType.PARCEL,
          transactionType: CustomerCreditTransactionType.CHARGE,
          referenceId: sanitizeString(parcelRow?.id),
          signedAmountPsw: Number(p.chargePsw ?? 0),
          notes: 'Parcel booking posted on customer credit',
          createdBy: input.createdBy,
        });
      }
    }

    const booking = {
      bookingId: sanitizeString(b?.id),
      parcels: createdParcels,
      payments: createdPayments,
    };
    await finalize?.(booking, tx);
    if (input.request) await finishBookingRequest(tx, input.request, booking);
    return booking;
  });
}
