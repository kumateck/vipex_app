import { and, asc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, customers } from '@/db/schemas';
import type { CustomerBookingMergeInput } from '@/shared/customers/booking-merge';
import { Conflict, NotFound } from '@/server/utils/http-error';
import { validateBookingMerge } from './booking-merge.rules';

const customerPreview = {
  id: customers.id,
  fullname: customers.fullname,
  customerType: customers.customerType,
  telephone: customers.telephone,
  telephone2: customers.telephone2,
  bookingTelephone: customers.bookingTelephone,
  bookingTelephone2: customers.bookingTelephone2,
  bookingMergedIntoId: customers.bookingMergedIntoId,
  version: sql<string>`md5(jsonb_build_array(
    ${customers.updatedAt}::text, ${customers.fullname}, ${customers.customerType},
    ${customers.telephone}, ${customers.telephone2}, ${customers.bookingTelephone},
    ${customers.bookingTelephone2}, ${customers.bookingMergedIntoId}
  )::text)`,
};

export async function findMergeCustomers(companyId: string, telephone: string) {
  return db
    .select(customerPreview)
    .from(customers)
    .where(
      and(
        eq(customers.companyId, companyId),
        eq(customers.isDeleted, false),
        or(eq(customers.telephone, telephone), eq(customers.telephone2, telephone)),
      ),
    )
    .orderBy(asc(customers.fullname), asc(customers.id))
    .limit(20);
}

export async function mergeCustomersForBooking(
  companyId: string,
  actorUserId: string,
  input: CustomerBookingMergeInput,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local lock_timeout = '3s'`);
    // The existing unique indexes cover one phone column each. Hold off other customer
    // writes while validating ownership across both slots and creating the routing rule.
    await tx.execute(sql`lock table customers in share row exclusive mode`);
    const selected = await tx
      .select(customerPreview)
      .from(customers)
      .where(
        and(
          eq(customers.companyId, companyId),
          eq(customers.isDeleted, false),
          inArray(customers.id, [input.sourceId, input.targetId]),
        ),
      )
      .orderBy(asc(customers.id))
      .for('update');
    const source = selected.find((row) => row.id === input.sourceId);
    const target = selected.find((row) => row.id === input.targetId);
    if (!source || !target) throw NotFound('Customer profile not found');
    const reason = validateBookingMerge(input, source, target);

    const phones = [input.telephone, input.telephone2];
    const [other] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(
          eq(customers.companyId, companyId),
          eq(customers.isDeleted, false),
          sql`${customers.id} not in (${source.id}, ${target.id})`,
          or(inArray(customers.telephone, phones), inArray(customers.telephone2, phones)),
        ),
      )
      .limit(1);
    if (other) throw Conflict('Another active customer owns one of the selected numbers');

    const updatedAt = new Date();
    await tx
      .update(customers)
      .set({
        bookingTelephone: input.telephone,
        bookingTelephone2: input.telephone2,
        updatedAt,
      })
      .where(eq(customers.id, target.id));
    await tx
      .update(customers)
      .set({
        bookingMergedIntoId: target.id,
        updatedAt,
      })
      .where(eq(customers.id, source.id));
    await tx.insert(auditLogs).values({
      companyId,
      actorUserId,
      entityType: 'customer',
      entityId: target.id,
      action: 'CUSTOMER_BOOKING_MERGED',
      message: 'Customer merged for future bookings',
      metadata: {
        source,
        target,
        telephone: input.telephone,
        telephone2: input.telephone2,
        reason,
      },
    });
    return {
      targetId: target.id,
      fullname: target.fullname,
      telephone: input.telephone,
      telephone2: input.telephone2,
    };
  });
}
