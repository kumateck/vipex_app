import { createId } from '@paralleldrive/cuid2';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  bookingRequests,
  bookings,
  branches,
  locations,
  parcels,
  selfServiceBookingDrafts,
  SelfServiceDraftStatus,
} from '@/db/schemas';
import { createSelfServiceDraftRepo } from '@/server/features/self-service/drafts.repository';
import {
  claimSelfServiceDraftSvc,
  completeSelfServiceDraftSvc,
  releaseSelfServiceDraftSvc,
} from '@/server/features/self-service/drafts.service';
import type { AuthUser } from '@/server/plugins/auth';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

describe('self-service claims', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  beforeAll(async () => {
    fixture = await createShelfPickupFixture();
  });
  afterAll(async () => {
    if (fixture) {
      await db.delete(bookingRequests).where(eq(bookingRequests.companyId, fixture.companyId));
      await db
        .delete(selfServiceBookingDrafts)
        .where(eq(selfServiceBookingDrafts.companyId, fixture.companyId));
      await fixture.cleanup();
    }
  });
  const agent = (sub: string) =>
    ({ companyId: fixture.companyId, branchId: fixture.branchId, sub }) as AuthUser;

  test('only the current holder releases the draft and another agent can reclaim it', async () => {
    const draft = await createSelfServiceDraftRepo({
      companyId: fixture.companyId,
      branchId: fixture.branchId,
      senderFullname: 'Original Sender',
      senderPhone: '0241234567',
      receiverFullname: 'Original Receiver',
      receiverPhone: '0247654321',
      parcelContent: 'Test documents',
      expiresAt: new Date(Date.now() + 300_000),
    });
    const id = draft!.id;
    const results = await Promise.allSettled([
      claimSelfServiceDraftSvc(id, agent(fixture.actor)),
      claimSelfServiceDraftSvc(id, agent(fixture.newPicker)),
    ]);
    const claims = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    expect(claims).toHaveLength(1);
    const claim = claims[0]!;
    expect(claim.expiresAt.getTime()).toBeGreaterThan(draft!.expiresAt.getTime());
    const holder = claim.claimedBy!;
    const other = holder === fixture.actor ? fixture.newPicker : fixture.actor;
    await expect(releaseSelfServiceDraftSvc(id, agent(other))).rejects.toThrow(
      'current claim holder',
    );
    expect(await releaseSelfServiceDraftSvc(id, agent(holder))).toMatchObject({
      status: SelfServiceDraftStatus.PENDING,
      claimedBy: null,
      senderFullname: 'Original Sender',
      receiverFullname: 'Original Receiver',
      expiresAt: claim.expiresAt,
    });
    expect(await claimSelfServiceDraftSvc(id, agent(other))).toMatchObject({ claimedBy: other });
  });
  test('requires a receiving location and returns the same completion when two requests race', async () => {
    const branchId = createId();
    const locationId = createId();
    const { companyId, actor } = fixture;
    await db
      .insert(branches)
      .values({ id: branchId, companyId, name: 'Destination', createdBy: actor });
    await db
      .insert(locations)
      .values({ id: locationId, companyId, branchId, name: 'Receiving', createdBy: actor });
    const draft = await createSelfServiceDraftRepo({
      companyId,
      branchId: fixture.branchId,
      destinationBranchId: branchId,
      senderFullname: 'Distinct sender',
      senderPhone: '0241234567',
      receiverFullname: 'Distinct receiver',
      receiverPhone: '0247654321',
      parcelContent: 'Books',
      expiresAt: new Date(Date.now() + 300_000),
    });
    const id = draft!.id;
    await claimSelfServiceDraftSvc(id, agent(actor));
    const input = {
      destinationId: branchId,
      chargeCedis: 10,
      parcelDetails: 'One box',
      paymentResponsibility: 'RECEIVER' as const,
      senderSettlementMode: 'PAY_NOW' as const,
      callSender: true,
      homeDeliveryRequested: true,
    };
    await expect(completeSelfServiceDraftSvc(id, input, agent(actor))).rejects.toThrow(
      'receiving location',
    );
    await expect(
      completeSelfServiceDraftSvc(
        id,
        { ...input, pickupLocationId: locationId },
        agent(fixture.newPicker),
      ),
    ).rejects.toThrow('Claim this draft');
    const completionInput = { ...input, pickupLocationId: locationId };
    const [first, second] = await Promise.all([
      completeSelfServiceDraftSvc(id, completionInput, agent(actor)),
      completeSelfServiceDraftSvc(id, completionInput, agent(actor)),
    ]);
    expect(second).toEqual(first);
    expect(await completeSelfServiceDraftSvc(id, completionInput, agent(actor))).toEqual(first);
    await expect(
      completeSelfServiceDraftSvc(id, { ...completionInput, chargeCedis: 11 }, agent(actor)),
    ).rejects.toThrow('different booking details');
    await expect(
      completeSelfServiceDraftSvc(id, completionInput, agent(fixture.newPicker)),
    ).rejects.toThrow('Claim this draft');

    const [completedDraft] = await db
      .select()
      .from(selfServiceBookingDrafts)
      .where(eq(selfServiceBookingDrafts.id, id));
    expect(completedDraft).toMatchObject({
      status: SelfServiceDraftStatus.COMPLETED,
      completedBy: actor,
      bookingId: first.bookingId,
      parcelId: first.parcels[0]?.id,
    });
    const savedBookings = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.companyId, companyId));
    expect(savedBookings).toHaveLength(2); // The fixture starts with one booking.
    expect(savedBookings).toContainEqual({ id: first.bookingId });
    const saved = await db.select().from(parcels).where(eq(parcels.companyId, companyId));
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: first.parcels[0]?.id,
      bookingCode: first.parcels[0]?.bookingCode,
      bookingId: first.bookingId,
      callSender: true,
      homeDeliveryRequested: true,
      senderNameSnapshot: 'Distinct sender',
      receiverNameSnapshot: 'Distinct receiver',
      pickupLocationId: locationId,
    });
    expect(saved[0]?.senderId).not.toBe(saved[0]?.receiverId);
  });
});
