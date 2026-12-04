import { afterAll, beforeAll } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  branches,
  cashierSessions,
  parcelReturnHandovers,
  parcels,
  payments,
  taxJournalItems,
} from '@/db/schemas';
import { encodeHandoverSignature } from '@/shared/shipments/handover-signature';
import { createShelfPickupFixture } from './shelf-pickup-fixture';

export const senderReturnSignature = encodeHandoverSignature(
  [
    [
      { x: 10, y: 20 },
      { x: 70, y: 30 },
    ],
  ],
  200,
  80,
);

type SenderReturnContext = {
  fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  sessionId: string;
  destinationId: string;
};

/**
 * Registers setup and cleanup for sender-return tests: a company fixture (the parcel's source
 * branch), a separate original destination branch and an active cashier session at the source.
 * Call inside `describe`; the returned object is filled before the tests run.
 */
export function useSenderReturnContext() {
  const context = { destinationId: createId() } as SenderReturnContext;
  beforeAll(async () => {
    context.fixture = await createShelfPickupFixture();
    const { fixture } = context;
    await db.insert(branches).values({
      id: context.destinationId,
      companyId: fixture.companyId,
      name: 'Accra test destination',
      createdBy: fixture.actor,
    });
    const [session] = await db
      .insert(cashierSessions)
      .values({
        cashierId: fixture.actor,
        branchId: fixture.branchId,
        scheduledStartTime: new Date(Date.now() - 60_000),
        scheduledEndTime: new Date(Date.now() + 86_400_000),
        status: 'ACTIVE',
      })
      .returning({ id: cashierSessions.id });
    context.sessionId = session!.id;
  });
  afterAll(async () => {
    const { fixture } = context;
    if (!fixture) return;
    const parcelIds = await db
      .select({ id: parcels.id })
      .from(parcels)
      .where(eq(parcels.companyId, fixture.companyId));
    for (const { id } of parcelIds)
      await db.delete(parcelReturnHandovers).where(eq(parcelReturnHandovers.parcelId, id));
    await db.delete(taxJournalItems).where(eq(taxJournalItems.companyId, fixture.companyId));
    await db.delete(payments).where(eq(payments.companyId, fixture.companyId));
    await db.delete(cashierSessions).where(eq(cashierSessions.cashierId, fixture.actor));
    await fixture.cleanup();
  });
  return context;
}
