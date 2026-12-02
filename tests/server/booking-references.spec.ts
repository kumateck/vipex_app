import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq, sql as sqlQuery } from 'drizzle-orm';
import { closeSql, db, sql } from '@/db/config';
import {
  bookingLocationPrefixes,
  bookingReferences,
  bookingReferenceSettings,
  branches,
  locations,
  parcels,
  ParcelStatus,
  PaymentMethod,
} from '@/db/schemas';
import {
  createManagedLocation,
  deleteManagedLocation,
  updateManagedLocation,
} from '@/server/features/locations/location-management';
import {
  createBookingReferenceIssuer,
  fingerprintBookingRequest,
  suggestLocationPrefix,
} from '@/server/features/booking-references';
import { createBookingWithParcelsSvc } from '@/server/features/shipments/booking-with-parcels.service';
import { getParcelByCodeRepo } from '@/server/features/shipments/parcel-repositories/parcel-code-lookup.repository';

import {
  actor,
  actorId,
  at,
  companyId,
  createBookingReferenceFixture,
} from '../utils/booking-reference-fixture';
const testEnabled = process.env.BOOKING_REFERENCE_INTEGRATION === '1';

describe.skipIf(!testEnabled)('global booking reference PostgreSQL integration', () => {
  let sourceLocationId: string;
  let destinationLocationId: string;
  let bookingId: string;

  beforeAll(async () => {
    const [database] = await sql`select current_database() as name`;
    if (
      database?.name !== 'vipex_booking_refs' ||
      process.env.TEST_DATABASE_URL !== 'postgres:///vipex_booking_refs'
    )
      throw new Error('Use an isolated migrated vipex_booking_refs database');
    ({ sourceLocationId, destinationLocationId, bookingId } =
      await createBookingReferenceFixture());
  });

  afterAll(async () => {
    await closeSql();
  });

  function row(id: string, bookingCode: string) {
    return {
      id,
      bookingId,
      bookingCode,
      companyId,
      sourceId: 'tamale',
      sourceLocationId,
      trackingCode: 'TRACK-' + id,
      destinationId: 'techiman',
      pickupLocationId: destinationLocationId,
      senderId: 'sender',
      receiverId: 'receiver',
      parcelDetails: 'One box',
      parcelContent: 'Clothes',
      status: ParcelStatus.CREATED,
      method: PaymentMethod.CASH,
      createdBy: actorId,
    };
  }

  test('protects historical codes and applies prefix uniqueness across companies', async () => {
    await db
      .insert(parcels)
      .values([
        row('legacy-one', 'old ref'),
        row('legacy-two', 'OLDREF'),
        row('legacy-three', 'OLDREF'),
      ]);
    const [legacy] = await db
      .select()
      .from(bookingReferences)
      .where(eq(bookingReferences.code, 'OLDREF'));
    expect(legacy?.formatVersion).toBe(1);
    await expect(getParcelByCodeRepo(companyId, 'OLDREF')).rejects.toThrow('Multiple parcels');
    expect((await getParcelByCodeRepo(companyId, 'TRACK-legacy-two'))?.id).toBe('legacy-two');

    const suggestion = await suggestLocationPrefix({
      companyId: 'other-company',
      branchId: 'tepa',
      name: 'VIP Bus Terminal',
      code: 'VT',
    });
    expect(suggestion).toMatchObject({
      branchCode: 'T',
      suggestedCode: 'VB',
      requestedAvailable: false,
    });
    await expect(
      createManagedLocation(
        { ...actor, companyId: 'other-company' },
        {
          branchId: 'tepa',
          name: 'VIP Bus Terminal',
          locationCode: 'VT',
        },
      ),
    ).rejects.toThrow('permanently reserved');
    const [location] = await db.select().from(locations).where(eq(locations.branchId, 'tepa'));
    expect(location).toBeUndefined();
  });

  test('commits one booking for concurrent retries and holds the original origin', async () => {
    await db.update(bookingReferenceSettings).set({ enabled: true, activatedAt: at });
    const body = {
      companyId,
      sourceId: 'tamale',
      sourceLocationId,
      senderId: 'sender',
      status: ParcelStatus.CREATED,
      createdBy: actorId,
      parcels: [
        {
          destinationId: 'techiman',
          pickupLocationId: destinationLocationId,
          receiverId: 'receiver',
          status: ParcelStatus.CREATED,
          parcelDetails: 'One box',
          parcelContent: 'Clothes',
          branchId: 'tamale',
          cashierUserId: actorId,
          method: PaymentMethod.CASH,
          chargeCedis: 30,
          plannedToBePaidCedis: 30,
        },
      ],
    };
    const request = {
      companyId,
      actorId,
      requestId: 'parallel-request-1',
      fingerprint: fingerprintBookingRequest(body),
    };
    const [one, two] = await Promise.all([
      createBookingWithParcelsSvc({ ...body, request }),
      createBookingWithParcelsSvc({ ...body, request }),
    ]);
    expect(one).toEqual(two);
    const parcel = one.parcels[0]!;
    expect(parcel.bookingCode).toMatch(/^TVT[1-9OND][0-9]{5}[A-Z]$/);
    const [reference] = await db
      .select()
      .from(bookingReferences)
      .where(eq(bookingReferences.code, parcel.bookingCode));
    expect(reference).toMatchObject({
      parcelId: parcel.id,
      originBranchId: 'tamale',
      originLocationId: sourceLocationId,
      claimed: true,
    });
    await db.update(parcels).set({ sourceLocationId: null }).where(eq(parcels.id, parcel.id));
    await expect(
      db.update(parcels).set({ bookingCode: 'CHANGED' }).where(eq(parcels.id, parcel.id)).execute(),
    ).rejects.toThrow();
    expect(
      (
        await db
          .select()
          .from(bookingReferences)
          .where(eq(bookingReferences.code, parcel.bookingCode))
      )[0],
    ).toEqual(reference);
    await expect(
      createBookingWithParcelsSvc({
        ...body,
        request: { ...request, fingerprint: fingerprintBookingRequest({ changed: true }) },
      }),
    ).rejects.toThrow('different booking details');
    await expect(
      db.insert(parcels).values(row('unreserved', 'TVTD00000A')).execute(),
    ).rejects.toThrow();
  });

  test('commits distinct reservations for parallel parcels at both locations', async () => {
    const secondOrigin = { sourceId: 'techiman', sourceLocationId: destinationLocationId };
    const origins = [
      { sourceId: 'tamale', sourceLocationId },
      secondOrigin,
      { sourceId: 'tamale', sourceLocationId },
    ];
    const codes = await Promise.all(
      origins.map((origin, index) =>
        db.transaction(async (tx) => {
          const id = `parallel-parcel-${index}`;
          const issue = await createBookingReferenceIssuer(tx, { companyId, ...origin }, at);
          const code = await issue(id);
          await tx.insert(parcels).values({ ...row(id, code), ...origin });
          return code;
        }),
      ),
    );
    expect(new Set(codes).size).toBe(origins.length);
    expect(codes.map((code) => code.slice(0, 3))).toEqual(['TVT', 'TMK', 'TVT']);
  });

  test('retries a forced database collision and rolls back unused reservations', async () => {
    await sql.unsafe(`
      CREATE FUNCTION test_booking_collision() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.format_version = 2 AND current_setting('vipex.test_collision', true) = 'on' THEN
          PERFORM set_config('vipex.test_collision', 'off', true);
          INSERT INTO booking_references (code, format_version) VALUES (NEW.code, 1);
        END IF;
        RETURN NEW;
      END;
      $$;
      CREATE TRIGGER booking_reference_test_collision BEFORE INSERT ON booking_references
      FOR EACH ROW EXECUTE FUNCTION test_booking_collision();
    `);
    let rolledBack = '';
    try {
      await expect(
        db.transaction(async (tx) => {
          await tx.execute(sqlQuery.raw("select set_config('vipex.test_collision', 'on', true)"));
          const issue = await createBookingReferenceIssuer(
            tx,
            { companyId, sourceId: 'tamale', sourceLocationId },
            at,
          );
          rolledBack = await issue('rollback-parcel');
          const found = await tx
            .select()
            .from(bookingReferences)
            .where(eq(bookingReferences.code, rolledBack));
          expect(found[0]).toMatchObject({
            formatVersion: 2,
            parcelId: 'rollback-parcel',
            claimed: false,
          });
          await tx.insert(parcels).values(row('rollback-parcel', rolledBack));
          throw new Error('rollback fixture');
        }),
      ).rejects.toThrow('rollback fixture');
      expect(rolledBack).toMatch(/^TVTD[0-9]{5}[A-Z]$/);
      expect(
        await db.select().from(bookingReferences).where(eq(bookingReferences.code, rolledBack)),
      ).toEqual([]);
    } finally {
      await sql.unsafe(
        'DROP TRIGGER booking_reference_test_collision ON booking_references; DROP FUNCTION test_booking_collision();',
      );
    }
  });

  test('protects issued prefixes and requires an explicit migration after a branch initial changes', async () => {
    await expect(
      updateManagedLocation(actor, sourceLocationId, { locationCode: 'VA' }),
    ).rejects.toThrow('issued location code');
    await db.update(branches).set({ name: 'Alt Tamale' }).where(eq(branches.id, 'tamale'));
    await expect(
      db.transaction((tx) =>
        createBookingReferenceIssuer(tx, { companyId, sourceId: 'tamale', sourceLocationId }, at),
      ),
    ).rejects.toThrow('branch name changed');
    await updateManagedLocation(actor, sourceLocationId, {
      locationCode: 'VT',
      migrateBookingPrefix: true,
    });
    const [old] = await db
      .select()
      .from(bookingLocationPrefixes)
      .where(eq(bookingLocationPrefixes.prefix, 'TVT'));
    expect(old?.retiredAt).toBeInstanceOf(Date);
    await deleteManagedLocation(actor, sourceLocationId);
    await expect(
      createManagedLocation(actor, {
        branchId: 'tamale',
        name: 'Another desk',
        locationCode: 'VT',
      }),
    ).rejects.toThrow('permanently reserved');
  });
});
