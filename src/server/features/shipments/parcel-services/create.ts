import { and, eq } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';
import type { AuthUser } from '@/server/plugins/auth';
import {
  resolveBookingExemptions,
  assertBookingExemptionsUnchanged,
  resolveReceivingStaff,
} from '../charge-exemption';
import { fromPesewas, toPesewas } from '@/server/utils/gh-money';
import { bookings, ParcelStatus } from '@/db/schemas';
import { BadRequest, Forbidden, NotFound } from '../../../utils/http-error';
import { createParcelRepo } from '../parcels.repository';
import { getParcelChargeValidationError } from '@/shared/shipments/parcel-charge-policy';
import { db } from '@/db/config';
import {
  beginBookingRequest,
  bookingReferencesEnabled,
  createBookingReferenceIssuer,
  finishBookingRequest,
  fingerprintBookingRequest,
  readBookingRequest,
} from '../../booking-references';
import { resolveReceivingPickupLocationsRepo } from '../../locations';

export async function createParcelSvc(
  input: {
    companyId: string;
    sourceId: string;
    destinationId: string;
    pickupLocationId?: string | null;
    bookingId: string;
    bookingCode?: string;
    trackingCode: string;
    senderId: string;
    receiverId: string;
    relatedStaffId?: string | null;
    status: number;
    parcelDetails: string;
    parcelContent: string;
    parcelValueCedis?: number | string | null;
    chargeCedis?: number | string | null;
    plannedToBePaidCedis?: number | string | null;
    method: number;
    createdBy?: string | null;
    cashierSessionId?: string | null;
  },
  options?: { actor: AuthUser; requestId?: string },
): Promise<{ id: string; bookingCode?: string }> {
  const strict = await bookingReferencesEnabled(db);
  const actor = options?.actor;
  if (
    strict &&
    (!actor?.companyId ||
      !actor.branchId ||
      actor.companyId !== input.companyId ||
      actor.branchId !== input.sourceId)
  ) {
    throw Forbidden('The booking must belong to your company and source branch');
  }
  const request =
    actor?.companyId && options?.requestId
      ? {
          companyId: actor.companyId,
          actorId: actor.sub,
          requestId: options.requestId,
          fingerprint: fingerprintBookingRequest({
            operation: 'create-parcel',
            input,
            sourceLocationId: actor.locationId ?? null,
          }),
        }
      : undefined;
  if (request) {
    const replay = await readBookingRequest(request);
    if (replay) return { id: replay.parcels[0]!.id, bookingCode: replay.parcels[0]!.bookingCode };
  }
  if (strict && !request) throw BadRequest('A booking request ID is required');

  if (
    !input.companyId ||
    !input.sourceId ||
    !input.destinationId ||
    !input.bookingId ||
    (!strict && !input.bookingCode) ||
    !input.trackingCode
  ) {
    throw BadRequest('Missing required fields');
  }
  if (input.status === ParcelStatus.RETURN_TO_SOURCE) {
    throw BadRequest('Use the destination branch return action to record a return to source');
  }
  const parcelValuePsw = input.parcelValueCedis != null ? toPesewas(input.parcelValueCedis) : 0n;
  const plannedToBePaidPsw =
    input.plannedToBePaidCedis != null ? toPesewas(input.plannedToBePaidCedis) : 0n;
  const chargePsw = input.chargeCedis != null ? toPesewas(input.chargeCedis) : plannedToBePaidPsw;
  const [chargeExemptCustomerType] = await resolveBookingExemptions({
    companyId: input.companyId,
    senderId: input.senderId,
    parcels: [input],
  });
  const chargeValidationError = getParcelChargeValidationError({
    chargeExemptCustomerType,
    chargeCedis: fromPesewas(chargePsw),
    plannedToBePaidCedis: fromPesewas(plannedToBePaidPsw),
  });
  if (chargeValidationError) throw BadRequest(chargeValidationError);
  const created = await db.transaction(async (tx) => {
    const replay = request ? await beginBookingRequest(tx, request) : null;
    if (replay) return { id: replay.parcels[0]!.id, bookingCode: replay.parcels[0]!.bookingCode };
    if (strict) {
      const [booking] = await tx
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            eq(bookings.id, input.bookingId),
            eq(bookings.companyId, input.companyId),
            eq(bookings.sourceId, input.sourceId),
          ),
        );
      if (!booking) throw NotFound('Booking not found in your source branch');
    }
    const id = createId();
    const sourceLocationId = strict ? (actor?.locationId ?? null) : null;
    const issueReference = strict
      ? await createBookingReferenceIssuer(tx, { ...input, sourceLocationId }, new Date())
      : null;
    const bookingCode = issueReference ? await issueReference(id) : input.bookingCode!;
    const exemptParcel = { ...input, chargeExemptCustomerType };
    await assertBookingExemptionsUnchanged(
      { companyId: input.companyId, senderId: input.senderId, parcels: [exemptParcel] },
      tx,
    );
    const relatedStaff = await resolveReceivingStaff(input.companyId, exemptParcel, tx);
    const [location] = await resolveReceivingPickupLocationsRepo(input.companyId, [input], tx);
    const parcel = await createParcelRepo(
      {
        id,
        companyId: input.companyId,
        sourceId: input.sourceId,
        sourceLocationId,
        destinationId: input.destinationId,
        pickupLocationId: location!.pickupLocationId,
        bookingId: input.bookingId,
        bookingCode,
        trackingCode: input.trackingCode,
        senderId: input.senderId,
        receiverId: input.receiverId,
        status:
          chargeExemptCustomerType != null && input.status === ParcelStatus.CREATED
            ? ParcelStatus.PROCESSED
            : input.status,
        parcelDetails: input.parcelDetails,
        parcelContent: input.parcelContent,
        parcelValuePsw: Number(parcelValuePsw),
        chargeExemptCustomerType,
        ...relatedStaff,
        chargePsw: Number(chargePsw),
        plannedToBePaidPsw: Number(plannedToBePaidPsw),
        method: input.method,
        createdBy: strict ? actor!.sub : (input.createdBy ?? null),
        cashierSessionId: input.cashierSessionId ?? null,
      },
      tx,
    );
    if (request)
      await finishBookingRequest(tx, request, {
        bookingId: input.bookingId,
        parcels: [{ id: parcel.id, bookingCode, trackingCode: input.trackingCode }],
        payments: [],
      });
    return { id: parcel.id, bookingCode };
  });
  return strict || request ? created : { id: created.id };
}
