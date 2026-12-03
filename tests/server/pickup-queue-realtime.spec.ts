import { expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels, rolePermissions } from '@/db/schemas';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  pickupQueueSocketHandlers,
  upgradePickupQueueSocket,
  type PickupQueueSocketData,
} from '@/server/features/pickup-queues/realtime';
import {
  createPickupQueueSvc,
  listActivePickupQueueCardsForBranchSvc,
} from '@/server/features/pickup-queues/service';
import { setPickupQueueHold } from '@/server/features/pickup-queues/hold';
import { listParcelsRepo } from '@/server/features/shipments/parcels.repository';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';
import { createTestAccessToken } from '../utils/auth-session';

async function connect(url: URL, userId: string) {
  const token = await createTestAccessToken({
    userId,
    email: `${userId}@example.test`,
    permissions: [],
  });
  const target = new URL(url);
  target.protocol = 'ws:';
  target.searchParams.set('token', token);
  const socket = new WebSocket(target);
  const messages: string[] = [];
  const changed = new EventTarget();
  socket.addEventListener('message', (event) => {
    messages.push((JSON.parse(String(event.data)) as { type: string }).type);
    changed.dispatchEvent(new Event('message'));
  });
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener('open', () => resolve(), { once: true });
    socket.addEventListener('error', () => reject(new Error('Queue socket rejected')), {
      once: true,
    });
  });
  return {
    socket,
    messages,
    waitFor: (type: string) => {
      if (messages.includes(type)) return Promise.resolve();
      return new Promise<void>((resolve, reject) => {
        const done = () => {
          if (!messages.includes(type)) return;
          clearTimeout(timer);
          changed.removeEventListener('message', done);
          resolve();
        };
        const timer = setTimeout(() => {
          changed.removeEventListener('message', done);
          reject(new Error(`No live event received for ${type}`));
        }, 1800);
        changed.addEventListener('message', done);
      });
    },
  };
}

test('committed queue changes update the board and notify only the assigned shelf picker', async () => {
  const branch = await createShelfPickupFixture({ usePickupQueue: true });
  const outsider = await createShelfPickupFixture({ usePickupQueue: true });
  const server = Bun.serve<PickupQueueSocketData>({
    hostname: '127.0.0.1',
    port: 0,
    fetch: upgradePickupQueueSocket,
    websocket: pickupQueueSocketHandlers,
  });
  const sockets: WebSocket[] = [];
  try {
    await db.insert(rolePermissions).values(
      [branch, outsider].map(({ companyId, roleId }) => ({
        companyId,
        roleId,
        permission: PermissionKeys.CanReadShelfPickerUpdate,
      })),
    );
    const board = await connect(server.url, branch.actor);
    sockets.push(board.socket);
    await board.waitFor('pickup-queue.changed');
    board.messages.length = 0;
    const picker = await connect(server.url, branch.newPicker);
    const other = await connect(server.url, outsider.actor);
    sockets.push(picker.socket, other.socket);

    const parcel = await branch.parcel(null);
    const scope = { companyId: branch.companyId, branchId: branch.branchId };
    const ticket = await createPickupQueueSvc({
      scope,
      parcelId: parcel.id,
      queuedBy: branch.actor,
      sendSms: false,
    });
    await board.waitFor('pickup-queue.changed');
    expect(ticket).toMatchObject({
      smsStatus: 'not-requested',
      pickupLocationName: branch.locationId,
    });
    expect(
      await createPickupQueueSvc({
        scope,
        parcelId: parcel.id,
        queuedBy: branch.actor,
        sendSms: false,
      }),
    ).toMatchObject({ id: ticket.id, smsStatus: 'existing' });
    expect(
      (await listActivePickupQueueCardsForBranchSvc({ ...scope, locationId: branch.locationId }))[0]
        ?.id,
    ).toBe(ticket.id);
    expect(
      await listActivePickupQueueCardsForBranchSvc({ ...scope, locationId: outsider.locationId }),
    ).toEqual([]);
    const found = await listParcelsRepo({
      companyId: branch.companyId,
      destinationId: branch.branchId,
      parcelCode: ticket.queueCode,
      pickupQueueTodayOnly: true,
      limit: 20,
      offset: 0,
    });
    expect(found.totalRecords).toBe(1);
    expect(found.data[0]?.id).toBe(parcel.id);

    board.messages.length = 0;
    await setPickupQueueHold({
      ...scope,
      queueId: ticket.id,
      actorId: branch.actor,
      comment: 'Customer away',
    });
    await board.waitFor('pickup-queue.changed');
    await db
      .update(parcels)
      .set({ shelfPickerStaffId: branch.newPicker })
      .where(eq(parcels.id, parcel.id));
    await picker.waitFor('pickup-queue.assigned');
    expect(board.messages).not.toContain('pickup-queue.assigned');
    expect(other.messages).toEqual([]);
    const mine = await listParcelsRepo({
      companyId: branch.companyId,
      shelfPickerUserId: branch.newPicker,
      pickupQueueTodayOnly: true,
      limit: 20,
      offset: 0,
    });
    expect(mine.data.map(({ id }) => id)).toEqual([parcel.id]);
  } finally {
    for (const socket of sockets) socket.close();
    await server.stop(true);
    await outsider.cleanup();
    await branch.cleanup();
  }
}, 10_000);
