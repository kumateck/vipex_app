import { expect, test } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { rolePermissions, roles, users } from '@/db/schemas';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  pickupQueueSocketHandlers,
  upgradePickupQueueSocket,
  type PickupQueueSocketData,
} from '@/server/features/pickup-queues/realtime';
import { signalReceiverHandoverChange } from '@/server/features/payments/services/receiver-handover-changes';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';
import { createTestAccessToken } from '../utils/auth-session';

const HANDOVER = 'receiver-handover.changed';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
  socket.addEventListener('message', (event) => {
    messages.push((JSON.parse(String(event.data)) as { type: string }).type);
  });
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener('open', () => resolve(), { once: true });
    socket.addEventListener('error', () => reject(new Error('Socket rejected')), { once: true });
  });
  return { socket, messages };
}

test('a handover change reaches only receiver-payment users on the same branch', async () => {
  const branch = await createShelfPickupFixture();
  const outsider = await createShelfPickupFixture();
  const server = Bun.serve<PickupQueueSocketData>({
    hostname: '127.0.0.1',
    port: 0,
    fetch: upgradePickupQueueSocket,
    websocket: pickupQueueSocketHandlers,
  });
  const sockets: WebSocket[] = [];
  try {
    // A same-branch user who can open the queue socket but cannot see handovers.
    const queueRole = createId();
    await db.insert(roles).values({
      id: queueRole,
      companyId: branch.companyId,
      name: queueRole,
      createdBy: branch.actor,
    });
    await db.update(users).set({ roleId: queueRole }).where(eq(users.id, branch.newPicker));
    const grant = (companyId: string, roleId: string, permission: string) => ({
      companyId,
      roleId,
      permission,
    });
    await db
      .insert(rolePermissions)
      .values([
        grant(branch.companyId, branch.roleId, PermissionKeys.CanCreateReceiverPayments),
        grant(outsider.companyId, outsider.roleId, PermissionKeys.CanCreateReceiverPayments),
        grant(branch.companyId, queueRole, PermissionKeys.CanReadShelfPickerUpdate),
      ]);
    const cashier = await connect(server.url, branch.actor);
    const queueOnly = await connect(server.url, branch.newPicker);
    const otherBranch = await connect(server.url, outsider.actor);
    sockets.push(cashier.socket, queueOnly.socket, otherBranch.socket);
    const scope = { companyId: branch.companyId, branchId: branch.branchId };

    // The PostgreSQL listener starts with the first socket; signal until it is live.
    for (let attempt = 0; attempt < 20 && !cashier.messages.includes(HANDOVER); attempt++) {
      signalReceiverHandoverChange(scope);
      await sleep(100);
    }
    expect(cashier.messages).toContain(HANDOVER);

    // Once listening (and earlier notices have drained), a change notifies only the branch cashier.
    await sleep(300);
    for (const client of [cashier, queueOnly, otherBranch]) client.messages.length = 0;
    signalReceiverHandoverChange(scope);
    for (let attempt = 0; attempt < 20 && !cashier.messages.includes(HANDOVER); attempt++) {
      await sleep(50);
    }
    await sleep(150);
    expect(cashier.messages).toEqual([HANDOVER]);
    expect(queueOnly.messages).not.toContain(HANDOVER);
    expect(otherBranch.messages).not.toContain(HANDOVER);
  } finally {
    for (const socket of sockets) socket.close();
    await server.stop(true);
    await branch.cleanup();
    await outsider.cleanup();
  }
}, 10_000);
