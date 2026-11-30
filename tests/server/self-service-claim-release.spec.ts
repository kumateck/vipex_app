import { createId } from '@paralleldrive/cuid2';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import {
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
    const holders = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value.claimedBy!] : [],
    );
    expect(holders).toHaveLength(1);
    const holder = holders[0]!;
    const other = holder === fixture.actor ? fixture.newPicker : fixture.actor;
    await expect(releaseSelfServiceDraftSvc(id, agent(other))).rejects.toThrow(
      'current claim holder',
    );
    expect(await releaseSelfServiceDraftSvc(id, agent(holder))).toMatchObject({
      status: SelfServiceDraftStatus.PENDING,
      claimedBy: null,
      senderFullname: 'Original Sender',
      receiverFullname: 'Original Receiver',
      expiresAt: draft!.expiresAt,
    });
    expect(await claimSelfServiceDraftSvc(id, agent(other))).toMatchObject({ claimedBy: other });
  });
  test('requires receiving location and commits only one completed parcel when two requests race', async () => {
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
    const results = await Promise.allSettled(
      Array.from({ length: 2 }, () =>
        completeSelfServiceDraftSvc(id, { ...input, pickupLocationId: locationId }, agent(actor)),
      ),
    );
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const saved = await db.select().from(parcels).where(eq(parcels.companyId, companyId));
    expect(saved).toMatchObject([
      {
        callSender: true,
        homeDeliveryRequested: true,
        senderNameSnapshot: 'Distinct sender',
        receiverNameSnapshot: 'Distinct receiver',
        pickupLocationId: locationId,
      },
    ]);
    expect(saved[0]?.senderId).not.toBe(saved[0]?.receiverId);
  });
});
