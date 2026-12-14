import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { Conflict } from '@/server/utils/http-error';
import { parcelReceiverOtps } from '@/db/schemas';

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
  values: typeof parcelReceiverOtps.$inferInsert & { deliveryRiderId: string },
) {
  return db.transaction(async (tx) => {
    const scope = `rider-otp:${values.parcelId}:${values.deliveryRiderId}`;
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${scope}, 0))`);
    const riderScope = and(
      eq(parcelReceiverOtps.parcelId, values.parcelId),
      eq(parcelReceiverOtps.deliveryRiderId, values.deliveryRiderId),
    );
    const now = new Date();
    const [recent] = await tx
      .select({ id: parcelReceiverOtps.id })
      .from(parcelReceiverOtps)
      .where(
        and(
          riderScope,
          gt(parcelReceiverOtps.expiresAt, now),
          gt(parcelReceiverOtps.createdAt, new Date(now.getTime() - 60_000)),
        ),
      )
      .limit(1);
    if (recent) throw Conflict('Wait 60 seconds before sending another delivery OTP.');
    await tx
      .update(parcelReceiverOtps)
      .set({ expiresAt: now, verificationToken: null, verificationTokenExpiresAt: null })
      .where(
        and(
          riderScope,
          sql`(${parcelReceiverOtps.expiresAt} > ${now.toISOString()}::timestamp or ${parcelReceiverOtps.verificationToken} is not null)`,
        ),
      );
    const [row] = await tx.insert(parcelReceiverOtps).values(values).returning();
    return row ?? null;
  });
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
