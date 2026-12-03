import type { Server, ServerWebSocket } from 'bun';
import { sql } from '@/db/config';
import { resolveRequestAuth } from '@/server/plugins/auth';
import { canReceivePickupQueueUpdates } from '@/shared/shipments/pickup-queue-realtime';
import { logger } from '@/server/utils/logger';

export type PickupQueueSocketData = {
  kind: 'pickup-queues';
  companyId: string;
  branchId: string;
  userId: string;
  expiresAt: number | null;
};

const rooms = new Map<string, Set<ServerWebSocket<PickupQueueSocketData>>>();
const roomKey = (companyId: string, branchId: string) => `${companyId}:${branchId}`;
const changeMessage = JSON.stringify({ type: 'pickup-queue.changed' });
let listening: Promise<unknown> | undefined;

function refreshRoom(
  sockets: Iterable<ServerWebSocket<PickupQueueSocketData>>,
  assignedTo?: string,
) {
  for (const socket of sockets) {
    try {
      if (socket.data.expiresAt && Date.now() >= socket.data.expiresAt) {
        socket.close(1008, 'Token expired');
      } else {
        if (!assignedTo) socket.send(changeMessage);
        else if (socket.data.userId === assignedTo) socket.send('{"type":"pickup-queue.assigned"}');
      }
    } catch {
      // Socket close cleans up the subscription.
    }
  }
}

function listenForPickupChanges() {
  listening ??= sql
    .listen(
      'vipex_pickup_queue',
      (payload) => {
        try {
          const value: unknown = JSON.parse(payload);
          if (
            Array.isArray(value) &&
            typeof value[0] === 'string' &&
            typeof value[1] === 'string'
          ) {
            refreshRoom(
              rooms.get(roomKey(value[0], value[1])) ?? [],
              typeof value[2] === 'string' ? value[2] : undefined,
            );
          }
        } catch {
          // Ignore malformed payloads.
        }
      },
      () => {
        // A PostgreSQL reconnection may have missed changes. Reconcile each active board.
        for (const sockets of rooms.values()) refreshRoom(sockets);
      },
    )
    .catch((error: unknown) => {
      listening = undefined;
      logger.error({ error }, 'Pickup queue change listener failed');
      for (const sockets of rooms.values()) {
        for (const socket of sockets) socket.close(1011, 'Queue updates temporarily unavailable');
      }
    });
  return listening;
}

export async function upgradePickupQueueSocket(
  request: Request,
  server: Server<PickupQueueSocketData>,
) {
  const headers = new Headers(request.headers);
  const token = new URL(request.url).searchParams.get('token')?.trim();
  if (token && !headers.has('authorization')) headers.set('authorization', `Bearer ${token}`);
  const { user } = await resolveRequestAuth({ request: new Request(request.url, { headers }) });
  if (!user) return new Response('Unauthorized', { status: 401 });
  if (!user.companyId || !user.branchId || !canReceivePickupQueueUpdates(user.permissions)) {
    return new Response('Queue permission required', { status: 403 });
  }
  const upgraded = server.upgrade(request, {
    data: {
      kind: 'pickup-queues',
      companyId: user.companyId,
      branchId: user.branchId,
      userId: user.sub,
      expiresAt: user.exp ? user.exp * 1000 : null,
    },
  });
  return upgraded ? undefined : new Response('Failed to upgrade websocket', { status: 426 });
}

export const pickupQueueSocketHandlers = {
  open(socket: ServerWebSocket<PickupQueueSocketData>) {
    const key = roomKey(socket.data.companyId, socket.data.branchId);
    const room = rooms.get(key) ?? new Set<ServerWebSocket<PickupQueueSocketData>>();
    room.add(socket);
    rooms.set(key, room);
    void listenForPickupChanges();
  },
  message(socket: ServerWebSocket<PickupQueueSocketData>, message: string | Buffer) {
    if (message.toString() !== 'ping') return;
    if (socket.data.expiresAt && Date.now() >= socket.data.expiresAt)
      socket.close(1008, 'Token expired');
    else socket.send(JSON.stringify({ type: 'communication.pong' }));
  },
  close(socket: ServerWebSocket<PickupQueueSocketData>) {
    const key = roomKey(socket.data.companyId, socket.data.branchId);
    const room = rooms.get(key);
    room?.delete(socket);
    if (!room?.size) rooms.delete(key);
  },
};
