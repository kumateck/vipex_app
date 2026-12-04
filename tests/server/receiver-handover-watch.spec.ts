import { expect, spyOn, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { db } from '@/db/config';
import { parcels } from '@/db/schemas';
import { receiverHandoverRoutes } from '@/server/features/payments/receiver-handover.routes';
import { collectReceiverPaymentAndDeliverSvc } from '@/server/features/payments/service';
import { encodeHandoverSignature } from '@/shared/shipments/handover-signature';
import { createTestAccessToken } from '../utils/auth-session';
import { createReceiverCashierSignatureFixture } from '../utils/receiver-cashier-signature-fixture';

test('finds a saved signature even when the watching API process was not notified', async () => {
  const fixture = await createReceiverCashierSignatureFixture();
  try {
    const { parcel, payment } = await fixture.setup();
    const { handoverId } = await collectReceiverPaymentAndDeliverSvc(payment);
    if (!handoverId) throw new Error('Expected a signature request');
    const token = await createTestAccessToken({
      userId: fixture.actor,
      email: `${fixture.actor}@example.test`,
      permissions: [],
    });
    const app = new Elysia().use(receiverHandoverRoutes);
    const get = async (path: string, query: URLSearchParams, signal?: AbortSignal) => {
      const response = await app.handle(
        new Request(`http://localhost${path}?${query}`, {
          headers: { authorization: `Bearer ${token}`, 'x-vipex-client': 'desktop' },
          signal,
        }),
      );
      expect(response.status).toBe(200);
      return response.json();
    };
    const watch = (query: URLSearchParams, signal?: AbortSignal) =>
      get('/receiver-handovers', query, signal);
    const dialogQuery = new URLSearchParams({ parcelId: parcel.id, handoverId });
    const listQuery = new URLSearchParams({ search: parcel.trackingCode });
    const [dialog, list] = await Promise.all([watch(dialogQuery), watch(listQuery)]);
    const unsigned = { id: parcel.id, handoverId, signedAt: null };
    expect(dialog.rows).toMatchObject([unsigned]);
    expect(list.rows).toMatchObject([unsigned]);
    dialogQuery.set('since', dialog.revision);
    dialogQuery.set('ifChanged', '1');
    listQuery.set('since', list.revision);
    listQuery.set('ifChanged', '1');

    const [saved] = await db
      .select({ pending: parcels.pendingReceiverHandover })
      .from(parcels)
      .where(eq(parcels.id, parcel.id));
    if (!saved?.pending) throw new Error('Expected the prepared handover');
    const signatureImage = encodeHandoverSignature(
      [
        [
          { x: 15, y: 17 },
          { x: 75, y: 29 },
        ],
      ],
      200,
      80,
    );
    const signedAt = new Date().toISOString();
    // A write committed elsewhere leaves this process's in-memory revision unchanged.
    await db
      .update(parcels)
      .set({
        pendingReceiverHandover: {
          ...saved.pending,
          capture: {
            source: 'touchscreen',
            signatureImage,
            capturedAt: signedAt,
            capturedBy: fixture.actor,
          },
        },
      })
      .where(eq(parcels.id, parcel.id));

    const signed = { ...unsigned, signedAt };
    expect(await watch(dialogQuery)).toMatchObject({ rows: [signed] });
    expect(
      await get(`/receiver-handovers/${parcel.id}/signature`, new URLSearchParams({ handoverId })),
    ).toEqual({ signatureImage, signedAt });
    expect(await watch(listQuery, AbortSignal.abort())).toEqual({
      unchanged: true,
      revision: list.revision,
    });

    // Advance the list's reconciliation deadline without extending the test by another wait.
    const clock = spyOn(Date, 'now').mockReturnValue(Date.now() + 15_000);
    try {
      expect(await watch(listQuery)).toMatchObject({ rows: [signed] });
    } finally {
      clock.mockRestore();
    }
  } finally {
    await fixture.cleanup();
  }
});
