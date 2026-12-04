import type { Server, ServerWebSocket } from 'bun';
import { sql } from '@/db/config';
import { resolveRequestAuth } from '@/server/plugins/auth';
import { RECEIVER_HANDOVER_CHANNEL } from '@/server/features/payments/services/receiver-handover-changes';
import { PermissionKeys } from '@/shared/permissions/constants';
import { canReceivePickupQueueUpdates } from '@/shared/shipments/pickup-queue-realtime';
import { logger } from '@/server/utils/logger';

export type PickupQueueSocketData = {
  kind: 'pickup-queues';
  companyId: string;
  branchId: string;
  userId: string;
  expiresAt: number | null;
  /** Receives `receiver-handover.changed` (Receiver Cashier and handover signature screens). */
  receiverHandovers: boolean;
};

type Socket = ServerWebSocket<PickupQueueSocketData>;
const rooms = new Map<string, Set<Socket>>();
const roomKey = (companyId: string, branchId: string) => `${companyId}:${branchId}`;
const changeMessage = JSON.stringify({ type: 'pickup-queue.changed' });
const handoverMessage = JSON.stringify({ type: 'receiver-handover.changed' });
let listening: Promise<unknown> | undefined;

function send(sockets: Iterable<Socket>, message: (socket: Socket) => string | undefined) {
  for (const socket of sockets) {
    try {
      if (socket.data.expiresAt && Date.now() >= socket.data.expiresAt) {
        socket.close(1008, 'Token expired');
        continue;
      }
      const text = message(socket);
      if (text) socket.send(text);
    } catch {
      // Socket close cleans up the subscription.
    }
  }
}

const refreshRoom = (sockets: Iterable<Socket>, assignedTo?: string) =>
  send(sockets, (socket) => {
    if (!assignedTo) return changeMessage;
    return socket.data.userId === assignedTo ? '{"type":"pickup-queue.assigned"}' : undefined;
  });
const refreshHandovers = (sockets: Iterable<Socket>) =>
  send(sockets, (socket) => (socket.data.receiverHandovers ? handoverMessage : undefined));

/** Payload `[companyId, branchId, extra?]`; returns the room and the optional third value. */
function roomFor(payload: string) {
  try {
    const value: unknown = JSON.parse(payload);
    if (Array.isArray(value) && typeof value[0] === 'string' && typeof value[1] === 'string') {
      return {
        sockets: rooms.get(roomKey(value[0], value[1])) ?? [],
        extra: typeof value[2] === 'string' ? value[2] : undefined,
      };
    }
  } catch {
    // Ignore malformed payloads.
  }
  return undefined;
}

// A PostgreSQL reconnection may have missed changes, so each `onlisten` reconciles every board.
function listenForChanges() {
  listening ??= Promise.all([
    sql.listen(
      'vipex_pickup_queue',
      (payload) => {
        const room = roomFor(payload);
        if (room) refreshRoom(room.sockets, room.extra);
      },
      () => {
        for (const sockets of rooms.values()) refreshRoom(sockets);
      },
    ),
    sql.listen(
      RECEIVER_HANDOVER_CHANNEL,
      (payload) => {
        const room = roomFor(payload);
        if (room) refreshHandovers(room.sockets);
      },
      () => {
        for (const sockets of rooms.values()) refreshHandovers(sockets);
      },
    ),
  ]).catch((error: unknown) => {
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
      receiverHandovers: (user.permissions ?? []).includes(
        PermissionKeys.CanCreateReceiverPayments,
      ),
    },
  });
  return upgraded ? undefined : new Response('Failed to upgrade websocket', { status: 426 });
}

export const pickupQueueSocketHandlers = {
  open(socket: Socket) {
    const key = roomKey(socket.data.companyId, socket.data.branchId);
    const room = rooms.get(key) ?? new Set<Socket>();
    room.add(socket);
    rooms.set(key, room);
    void listenForChanges();
  },
  message(socket: Socket, message: string | Buffer) {
    if (message.toString() !== 'ping') return;
    if (socket.data.expiresAt && Date.now() >= socket.data.expiresAt)
      socket.close(1008, 'Token expired');
    else socket.send(JSON.stringify({ type: 'communication.pong' }));
  },
  close(socket: Socket) {
    const key = roomKey(socket.data.companyId, socket.data.branchId);
    const room = rooms.get(key);
    room?.delete(socket);
    if (!room?.size) rooms.delete(key);
  },
};
