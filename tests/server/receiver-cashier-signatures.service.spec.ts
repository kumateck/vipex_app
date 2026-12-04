import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { errorHandler } from '@/server/middlewares/error-handler';
import { paymentsRoutes } from '@/server/features/payments/routes';
import { getReceiverReceiptReprintSvc } from '@/server/features/receipt-reprint/receiver-receipt-reprint.service';
import { createTestAccessToken } from '../utils/auth-session';
import { db } from '@/db/config';
import {
  auditLogs,
  branches,
  parcels,
  payments,
  pickupQueues,
  receivingOffices,
} from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { collectReceiverPaymentAndDeliverSvc } from '@/server/features/payments/service';
import {
  captureReceiverHandoverSignature,
  confirmSignedReceiverHandover,
  getReceiverHandoverPreview,
  listReceiverHandovers,
} from '@/server/features/payments/services/receiver-handover.service';
import { waitForReceiverHandoverChange } from '@/server/features/payments/services/receiver-handover-changes';
import type { ReceiverHandoverPage } from '@/shared/shipments/receiver-cashier-signature';
import { encodeHandoverSignature } from '@/shared/shipments/handover-signature';
import { createReceiverCashierSignatureFixture } from '../utils/receiver-cashier-signature-fixture';
import { wacomSignature } from '../utils/wacom-signature-fixture';

const app = new Elysia().use(errorHandler).group('/payments', (route) => route.use(paymentsRoutes));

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

describe('Receiver Cashier signature handover', () => {
  let fixture: Awaited<ReturnType<typeof createReceiverCashierSignatureFixture>>;
  beforeAll(async () => {
    fixture = await createReceiverCashierSignatureFixture();
  });
  afterAll(async () => fixture?.cleanup());

  test('wakes the mobile list and open desktop dialog without confirming delivery', async () => {
    const { parcel, ticket, scope, payment } = await fixture.setup();
    const [office] = await db
      .insert(receivingOffices)
      .values({
        locationId: fixture.locationId,
        name: 'Office 3',
      })
      .returning({ id: receivingOffices.id });
    await db
      .update(parcels)
      .set({
        pickupLocationId: fixture.locationId,
        receivingOfficeId: office!.id,
      })
      .where(eq(parcels.id, parcel.id));
    await expect(
      collectReceiverPaymentAndDeliverSvc({ ...payment, requestSignature: false }),
    ).rejects.toThrow('Branch signature settings changed');
    const initial = await waitForReceiverHandoverChange(scope);
    const mobileUpdate = waitForReceiverHandoverChange(scope, initial.revision);
    const processed = await collectReceiverPaymentAndDeliverSvc(payment);
    expect(processed).toMatchObject({
      awaitingSignature: true,
      status: ParcelStatus.AWAITING_PICKUP,
      payment: null,
    });
    expect(await db.select().from(payments).where(eq(payments.parcelId, parcel.id))).toHaveLength(
      0,
    );
    const pendingRevision = await mobileUpdate;
    expect(pendingRevision.revision).not.toBe(initial.revision);
    const list = await listReceiverHandovers({ ...scope, search: parcel.trackingCode });
    const [pending] = list.rows;
    expect(pending).toMatchObject({
      id: parcel.id,
      signedAt: null,
      collectorName: 'Shelf customer',
      associateName: fixture.oldPicker,
      pickupLocationName: fixture.locationId,
      receivingOfficeName: 'Office 3',
    });
    expect((await listReceiverHandovers({ ...scope, branchId: fixture.companyId })).rows).toEqual(
      [],
    );
    const action = {
      ...scope,
      parcelId: parcel.id,
      handoverId: pending!.handoverId,
      actorId: fixture.actor,
    };
    expect(processed.handoverId).toBe(action.handoverId);
    await expect(collectReceiverPaymentAndDeliverSvc(payment)).rejects.toThrow('already prepared');
    await expect(confirmSignedReceiverHandover(action)).rejects.toThrow('must sign');
    await expect(
      captureReceiverHandoverSignature({
        ...action,
        signature: { source: 'touchscreen', signatureImage: '' },
      }),
    ).rejects.toThrow('usable signature');

    const token = await createTestAccessToken({
      userId: fixture.actor,
      email: `${fixture.actor}@example.test`,
      permissions: [],
    });
    const confirmRequest = (client: 'desktop' | 'mobile') =>
      new Request(`http://localhost/payments/receiver-handovers/${parcel.id}/confirm`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
          'x-vipex-client': client,
        },
        body: JSON.stringify({ handoverId: action.handoverId }),
      });
    expect((await app.handle(confirmRequest('mobile'))).status).toBe(403);
    expect((await app.handle(confirmRequest('desktop'))).status).toBe(409);
    const watchDialog = async (since?: string, handoverId = action.handoverId) => {
      const query = new URLSearchParams({ parcelId: parcel.id, handoverId });
      if (since) query.set('since', since);
      const res = await app.handle(
        new Request(`http://localhost/payments/receiver-handovers?${query}`, {
          headers: { authorization: `Bearer ${token}`, 'x-vipex-client': 'desktop' },
        }),
      );
      expect(res.status).toBe(200);
      return res.json() as Promise<ReceiverHandoverPage>;
    };
    const dialog = await watchDialog();
    expect(dialog.rows).toEqual([pending!]);
    // An aborted signal ends the wait at once, standing in for the four-second timeout.
    const settledWatch = async (params: Record<string, string>) => {
      const query = new URLSearchParams({ parcelId: parcel.id, ...params });
      const res = await app.handle(
        new Request(`http://localhost/payments/receiver-handovers?${query}`, {
          headers: { authorization: `Bearer ${token}`, 'x-vipex-client': 'desktop' },
          signal: AbortSignal.abort(),
        }),
      );
      expect(res.status).toBe(200);
      return res.json() as Promise<Record<string, unknown>>;
    };
    expect(
      await settledWatch({ handoverId: action.handoverId, since: dialog.revision, ifChanged: '1' }),
    ).toEqual({ unchanged: true, revision: dialog.revision });
    // Clients without the opt-in, such as older mobile builds, still receive the full page.
    expect(
      await settledWatch({ handoverId: action.handoverId, since: dialog.revision }),
    ).toMatchObject({ rows: [pending!], revision: dialog.revision });
    // A stale revision always returns the page, even with the opt-in.
    expect(
      await settledWatch({ handoverId: action.handoverId, since: 'stale:0', ifChanged: '1' }),
    ).toMatchObject({ rows: [pending!], revision: expect.any(String) });
    expect((await watchDialog(undefined, fixture.oldPicker)).rows).toEqual([]);
    const desktopUpdate = watchDialog(dialog.revision);
    const signed = await captureReceiverHandoverSignature({
      ...action,
      actorId: fixture.newPicker,
      signature: { source: 'touchscreen', signatureImage },
    });
    const updatedDialog = await desktopUpdate;
    expect(updatedDialog.revision).not.toBe(dialog.revision);
    expect(updatedDialog.rows).toMatchObject([
      { handoverId: action.handoverId, signedAt: signed.signedAt },
    ]);
    expect(await getReceiverHandoverPreview(action)).toMatchObject({
      signatureImage,
      signedAt: signed.signedAt,
    });
    const [before] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
    expect(before?.status).toBe(ParcelStatus.AWAITING_PICKUP);
    expect(before?.confirmedAt).toBeNull();
    expect(before?.plannedToBePaidPsw).toBe(1_000);
    expect(await db.select().from(payments).where(eq(payments.parcelId, parcel.id))).toHaveLength(
      0,
    );
    const yesterday = new Date();
    yesterday.setUTCHours(0, 0, 0, 0);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    await db
      .update(pickupQueues)
      .set({ queueDate: yesterday })
      .where(eq(pickupQueues.id, ticket.id));
    const results = await Promise.all([
      confirmSignedReceiverHandover(action),
      confirmSignedReceiverHandover(action),
    ]);
    expect(results.filter(({ alreadyConfirmed }) => !alreadyConfirmed)).toHaveLength(1);
    const [after] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
    expect(after?.pendingReceiverHandover).toBeNull();
    expect((await watchDialog()).rows).toEqual([]);
    expect(after?.status).toBe(ParcelStatus.DELIVERED_BY_OFFICE);
    expect(after?.deliveryConfirmationSnapshot?.receiverCashierSignature).toMatchObject({
      signatureImage,
      collectorId: parcel.receiverId,
      capturedBy: fixture.newPicker,
    });
    expect(await db.select().from(payments).where(eq(payments.parcelId, parcel.id))).toHaveLength(
      1,
    );
    expect(await db.select().from(auditLogs).where(eq(auditLogs.entityId, parcel.id))).toHaveLength(
      1,
    );
    const [queue] = await db.select().from(pickupQueues).where(eq(pickupQueues.id, ticket.id));
    expect(
      await getReceiverReceiptReprintSvc(
        parcel.id,
        {
          ...scope,
          sub: fixture.actor,
          email: `${fixture.actor}@example.test`,
        },
        true,
      ),
    ).toMatchObject({
      receiverPrincipalPsw: 1_000,
      receivedByName: 'Shelf customer',
      parcel: { trackingCode: parcel.trackingCode },
    });
    expect(queue?.endedAt).toBeInstanceOf(Date);
  });

  test.each(['browser', 'desktop'])(
    'captures Wacom in %s and leaves payment pending',
    async (client) => {
      const { parcel, payment } = await fixture.setup();
      const { handoverId } = await collectReceiverPaymentAndDeliverSvc(payment);
      const token = await createTestAccessToken({
        userId: fixture.actor,
        email: `${fixture.actor}@example.test`,
        permissions: [],
      });
      const post = (native?: string, signature = wacomSignature) =>
        app.handle(
          new Request(`http://localhost/payments/receiver-handovers/${parcel.id}/signature`, {
            method: 'POST',
            headers: {
              authorization: `Bearer ${token}`,
              'content-type': 'application/json',
              ...(native ? { 'x-vipex-client': native } : {}),
            },
            body: JSON.stringify({ handoverId, signature }),
          }),
        );
      expect((await post('mobile')).status).toBe(403);
      expect(
        (await post(undefined, { ...wacomSignature, signatureImage: 'data:image/svg+xml,<svg/>' }))
          .status,
      ).toBe(400);
      expect((await post(client === 'desktop' ? 'desktop' : undefined)).status).toBe(200);
      const [row] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
      expect(row?.pendingReceiverHandover?.capture).toMatchObject(wacomSignature);
      expect(row?.status).toBe(ParcelStatus.AWAITING_PICKUP);
      expect(await db.select().from(payments).where(eq(payments.parcelId, parcel.id))).toHaveLength(
        0,
      );
    },
  );

  test('keeps the original payment and delivery action when the branch turns signing off', async () => {
    const { parcel, payment } = await fixture.setup();
    await db
      .update(branches)
      .set({ requireReceiverCashierSignature: false })
      .where(eq(branches.id, fixture.branchId));
    try {
      expect(
        await collectReceiverPaymentAndDeliverSvc({ ...payment, requestSignature: undefined }),
      ).toMatchObject({ awaitingSignature: false, status: ParcelStatus.DELIVERED_BY_OFFICE });
      const [saved] = await db.select().from(parcels).where(eq(parcels.id, parcel.id));
      expect(saved?.pendingReceiverHandover).toBeNull();
      expect(saved?.confirmedAt).toBeInstanceOf(Date);
    } finally {
      await db
        .update(branches)
        .set({ requireReceiverCashierSignature: true })
        .where(eq(branches.id, fixture.branchId));
    }
  });
});
