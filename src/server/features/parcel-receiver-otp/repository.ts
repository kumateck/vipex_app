import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, desc, eq, gt, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { Conflict } from '@/server/utils/http-error';
import { parcelReceiverOtps, parcels } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';

type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export type TargetReceiver = 'main' | 'second';
export type PhoneSlot = 'primary' | 'secondary';

// A code or token issued before a customer correction must still belong to a
// telephone on the parcel's current linked receiver, including after a racing resend.
const otpRole = sql`case when ${parcelReceiverOtps.targetReceiver} = 'main'
  then 'receiver' else 'secondReceiver' end`;
export const currentReceiverPhone = sql`exists (
  select 1 from parcels p
  join customers c on c.id = case
    when ${parcelReceiverOtps.targetReceiver} = 'main' then p.receiver_id
    when ${parcelReceiverOtps.targetReceiver} = 'second' then p.second_receiver_id
  end
  where p.id = ${parcelReceiverOtps.parcelId}
    and p.company_id = ${parcelReceiverOtps.companyId}
    and c.company_id = p.company_id and not p.is_deleted and not c.is_deleted
    and (${parcelReceiverOtps.phone} = ${parcelBookingPhone(otpRole, sql.raw('c.telephone'), 0, sql.raw('p.booking_phone_overrides'))} or (
      ${parcelReceiverOtps.targetReceiver} = 'main' and ${parcelReceiverOtps.phone} = ${parcelBookingPhone('receiver', sql.raw('c.telephone2'), 1, sql.raw('p.booking_phone_overrides'))}
    ))
)`;

export async function createParcelReceiverOtpRepo(values: typeof parcelReceiverOtps.$inferInsert) {
  const [row] = await db.insert(parcelReceiverOtps).values(values).returning();
  return row ?? null;
}

export async function renewRiderOtpRepo(
  values: typeof parcelReceiverOtps.$inferInsert & {
    deliveryRiderId: string;
    targetReceiver: TargetReceiver;
  },
) {
  return db.transaction(async (tx) => {
    // Use the same parcel lock as handover so a racing request cannot issue a code after completion.
    const [parcel] = await tx
      .select({ id: parcels.id })
      .from(parcels)
      .where(
        and(
          eq(parcels.id, values.parcelId),
          eq(parcels.companyId, values.companyId),
          eq(parcels.status, ParcelStatus.DISPATCHED),
          eq(parcels.isDeleted, false),
        ),
      )
      .for('update');
    if (!parcel) throw Conflict('Delivery must be dispatched to send a receiver OTP');

    const receiverScope = and(
      riderDeliveryOtpScope(values.parcelId, values.deliveryRiderId),
      eq(parcelReceiverOtps.targetReceiver, values.targetReceiver),
    );
    const now = new Date();
    const [recent] = await tx
      .select({ id: parcelReceiverOtps.id })
      .from(parcelReceiverOtps)
      .where(
        and(
          receiverScope,
          gt(parcelReceiverOtps.expiresAt, now),
          gt(parcelReceiverOtps.createdAt, new Date(now.getTime() - 60_000)),
        ),
      )
      .limit(1);
    if (recent) throw Conflict('Wait 60 seconds before sending another delivery OTP.');
    await expireActiveRiderOtps(tx, now, receiverScope);
    const [row] = await tx.insert(parcelReceiverOtps).values(values).returning();
    return row ?? null;
  });
}

function riderDeliveryOtpScope(parcelId: string, riderId: string) {
  return and(
    eq(parcelReceiverOtps.parcelId, parcelId),
    eq(parcelReceiverOtps.deliveryRiderId, riderId),
  );
}

function expireActiveRiderOtps(executor: DbExecutor, now: Date, scope: ReturnType<typeof and>) {
  return executor
    .update(parcelReceiverOtps)
    .set({ expiresAt: now, verificationToken: null, verificationTokenExpiresAt: null })
    .where(
      and(
        scope,
        or(gt(parcelReceiverOtps.expiresAt, now), isNotNull(parcelReceiverOtps.verificationToken)),
      ),
    );
}

export function expireRiderHandoverOtpsRepo(
  parcelId: string,
  riderId: string,
  executor: DbExecutor,
) {
  return expireActiveRiderOtps(executor, new Date(), riderDeliveryOtpScope(parcelId, riderId));
}

export function expireSecondReceiverOtpsRepo(parcelId: string, now: Date, executor: DbExecutor) {
  return executor
    .update(parcelReceiverOtps)
    .set({ expiresAt: now, verificationToken: null, verificationTokenExpiresAt: null })
    .where(
      and(
        eq(parcelReceiverOtps.parcelId, parcelId),
        eq(parcelReceiverOtps.targetReceiver, 'second'),
      ),
    );
}

function otpRiderScope(riderId?: string) {
  return riderId
    ? eq(parcelReceiverOtps.deliveryRiderId, riderId)
    : isNull(parcelReceiverOtps.deliveryRiderId);
}

export async function getActiveParcelReceiverOtpRepo(
  parcelId: string,
  targetReceiver: TargetReceiver,
  riderId?: string,
  verifiedOnly = false,
) {
  const [row] = await db
    .select()
    .from(parcelReceiverOtps)
    .where(
      and(
        eq(parcelReceiverOtps.parcelId, parcelId),
        eq(parcelReceiverOtps.targetReceiver, targetReceiver),
        verifiedOnly
          ? gt(parcelReceiverOtps.verificationTokenExpiresAt, new Date())
          : and(
              isNull(parcelReceiverOtps.verifiedAt),
              gt(parcelReceiverOtps.expiresAt, new Date()),
            ),
        isNull(parcelReceiverOtps.batchScope),
        otpRiderScope(riderId),
        currentReceiverPhone,
      ),
    )
    .orderBy(desc(parcelReceiverOtps.createdAt))
    .limit(1);

  return row ?? null;
}

export async function incrementOtpAttemptsRepo(id: string) {
  const [row] = await db
    .update(parcelReceiverOtps)
    .set({ attempts: sql`${parcelReceiverOtps.attempts} + 1` })
    .where(eq(parcelReceiverOtps.id, id))
    .returning({ attempts: parcelReceiverOtps.attempts });

  return row ?? null;
}

export async function markOtpVerifiedRepo(
  id: string,
  input: { verificationToken: string; verificationTokenExpiresAt: Date },
) {
  const [row] = await db
    .update(parcelReceiverOtps)
    .set({
      verifiedAt: new Date(),
      verificationToken: input.verificationToken,
      verificationTokenExpiresAt: input.verificationTokenExpiresAt,
    })
    .where(
      and(
        eq(parcelReceiverOtps.id, id),
        gt(parcelReceiverOtps.expiresAt, new Date()),
        isNull(parcelReceiverOtps.verifiedAt),
        sql`${parcelReceiverOtps.attempts} < ${parcelReceiverOtps.maxAttempts}`,
        currentReceiverPhone,
      ),
    )
    .returning();

  return row ?? null;
}

export async function getVerifiedOtpByTokenRepo(
  parcelId: string,
  targetReceiver: TargetReceiver,
  token: string,
  executor: DbExecutor = db,
  riderId?: string,
) {
  const query = executor
    .select()
    .from(parcelReceiverOtps)
    .where(
      and(
        eq(parcelReceiverOtps.parcelId, parcelId),
        eq(parcelReceiverOtps.targetReceiver, targetReceiver),
        eq(parcelReceiverOtps.verificationToken, token),
        gt(parcelReceiverOtps.verificationTokenExpiresAt, new Date()),
        isNull(parcelReceiverOtps.batchScope),
        otpRiderScope(riderId),
        currentReceiverPhone,
      ),
    )
    .orderBy(desc(parcelReceiverOtps.createdAt))
    .limit(1);

  const [row] = await (riderId ? query.for('update') : query);
  return row ?? null;
}

export async function consumeOtpTokenRepo(id: string, executor: DbExecutor = db) {
  await executor
    .update(parcelReceiverOtps)
    .set({ verificationToken: null, verificationTokenExpiresAt: null })
    .where(eq(parcelReceiverOtps.id, id));
}

export async function expireFailedParcelReceiverOtpRepo(id: string) {
  await db
    .update(parcelReceiverOtps)
    .set({
      expiresAt: new Date(),
      verificationToken: null,
      verificationTokenExpiresAt: null,
    })
    .where(eq(parcelReceiverOtps.id, id));
}
