import { createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { bookingRequests } from '@/db/schemas';
import { Conflict } from '@/server/utils/http-error';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type BookingRequest = {
  companyId: string;
  actorId: string;
  requestId: string;
  fingerprint: string;
};
type Result = NonNullable<typeof bookingRequests.$inferSelect.result>;

export function fingerprintBookingRequest(payload: unknown) {
  const canonical = JSON.stringify(payload, (_key, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(
        Object.keys(value)
          .sort()
          .map((key) => [key, value[key]]),
      );
    }
    return value;
  });
  return createHash('sha256').update(canonical).digest('hex');
}

function requestFilter(request: BookingRequest) {
  return and(
    eq(bookingRequests.companyId, request.companyId),
    eq(bookingRequests.actorId, request.actorId),
    eq(bookingRequests.requestId, request.requestId),
  );
}

export async function readBookingRequest(
  request: BookingRequest,
  executor: Pick<Tx, 'select'> = db,
) {
  const [row] = await executor
    .select()
    .from(bookingRequests)
    .where(requestFilter(request))
    .limit(1);
  if (!row) return null;
  if (row.fingerprint !== request.fingerprint)
    throw Conflict('This booking request ID was already used for different booking details');
  if (!row.result) throw Conflict('This booking is still being processed. Retry the same request.');
  return row.result;
}

export async function beginBookingRequest(tx: Tx, request: BookingRequest) {
  const [inserted] = await tx
    .insert(bookingRequests)
    .values(request)
    .onConflictDoNothing()
    .returning({ key: bookingRequests.requestId });
  return inserted ? null : readBookingRequest(request, tx);
}

export async function finishBookingRequest(tx: Tx, request: BookingRequest, result: Result) {
  await tx.update(bookingRequests).set({ result }).where(requestFilter(request));
}
