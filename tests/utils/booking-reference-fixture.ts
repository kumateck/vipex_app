import { db } from '@/db/config';
import { bookings, branches, companies, customers, roles, users } from '@/db/schemas';
import { createManagedLocation } from '@/server/features/locations/location-management';

export const companyId = 'ref-company';
export const actorId = 'ref-actor';
export const actor = { companyId, actorId, canMigrateBranchPrefix: true };
export const at = new Date('2026-12-02T12:00:00Z');

export async function createBookingReferenceFixture() {
  const [existing] = await db.select({ id: companies.id }).from(companies).limit(1);
  if (existing) throw new Error('Booking reference integration requires an empty database');
  await db.insert(companies).values([
    { id: companyId, name: 'Reference test', type: 'courier', code: 'REF', createdBy: actorId },
    {
      id: 'other-company',
      name: 'Other company',
      type: 'courier',
      code: 'OTH',
      createdBy: actorId,
    },
  ]);
  await db.insert(branches).values([
    { id: 'tamale', companyId, name: 'Tamale', createdBy: actorId },
    { id: 'techiman', companyId, name: 'Techiman', createdBy: actorId },
    { id: 'tepa', companyId: 'other-company', name: 'Tepa', createdBy: actorId },
  ]);
  await db
    .insert(roles)
    .values({ id: 'ref-role', companyId, name: 'Reference admin', createdBy: actorId });
  await db.insert(users).values({
    id: actorId,
    companyId,
    branchId: 'tamale',
    roleId: 'ref-role',
    fullname: 'Sample Admin',
    telephone: '0200000000',
    email: 'ref@example.test',
    createdBy: actorId,
  });
  const origin = await createManagedLocation(actor, {
    branchId: 'tamale',
    name: 'VIP Bus Terminal',
    locationCode: 'VT',
  });
  const destination = await createManagedLocation(actor, {
    branchId: 'techiman',
    name: 'Techiman Market',
    locationCode: 'MK',
  });
  await db.insert(customers).values([
    { id: 'sender', companyId, fullname: 'Sample Sender', createdBy: actorId },
    { id: 'receiver', companyId, fullname: 'Sample Receiver', createdBy: actorId },
  ]);
  const [booking] = await db
    .insert(bookings)
    .values({
      companyId,
      sourceId: 'tamale',
      createdBy: actorId,
      createdAt: at,
    })
    .returning({ id: bookings.id });
  return {
    sourceLocationId: origin.id,
    destinationLocationId: destination.id,
    bookingId: booking!.id,
  };
}
