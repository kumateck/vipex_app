import { serve, type ServerWebSocket } from 'bun';
import { apiFetch } from './server/app';
import { logger as devLogger } from './server/utils/logger';
import { join, resolve } from 'node:path';
import { getWebCacheHeaders } from './server/utils/web-cache';
import { installProcessErrorHandlers } from './server/services/observability/error-monitor';
import { startServerLifecycle } from './server/services/observability/runtime-lifecycle';
import {
  communicationSocketHandlers,
  upgradeCommunicationSocket,
  type CommunicationSocketData,
} from './server/features/communication/realtime';

import {
  pickupQueueSocketHandlers,
  upgradePickupQueueSocket,
  type PickupQueueSocketData,
} from './server/features/pickup-queues/realtime';

type SocketData = CommunicationSocketData | PickupQueueSocketData;

const webDistDir = resolve(process.cwd(), 'apps/web/dist');
const webIndexPath = join(webDistDir, 'index.html');

const isPathInside = (targetPath: string, basePath: string) => {
  const normalizedTarget = resolve(targetPath);
  const normalizedBase = resolve(basePath);
  return normalizedTarget === normalizedBase || normalizedTarget.startsWith(`${normalizedBase}/`);
};

async function serveWebAsset(req: Request): Promise<Response> {
  const { pathname } = new URL(req.url);
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = resolve(webDistDir, relativePath);

  if (isPathInside(filePath, webDistDir)) {
    const asset = Bun.file(filePath);
    if (await asset.exists()) {
      return new Response(asset, { headers: getWebCacheHeaders(pathname) });
    }
  }

  if (pathname.startsWith('/assets/')) {
    return new Response('Build asset not found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const index = Bun.file(webIndexPath);
  if (await index.exists()) {
    return new Response(index, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        ...getWebCacheHeaders(pathname, true),
      },
    });
  }

  return new Response('Frontend build not found. Run "bun run build:web".', {
    status: 500,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

// One Bun server for Frontend + API + Swagger
const server = serve<SocketData>({
  idleTimeout: 60,
  async fetch(req, server) {
    const { pathname, searchParams } = new URL(req.url);

    // Mobile builds up to 2026-12 open the socket with a trailing slash.
    if (pathname === '/v1/communication/ws' || pathname === '/v1/communication/ws/') {
      return searchParams.get('channel') === 'pickup-queues'
        ? upgradePickupQueueSocket(req, server)
        : upgradeCommunicationSocket(req, server);
    }

    // Swagger / OpenAPI and API routes
    if (
      pathname === '/docs' ||
      pathname.startsWith('/docs/') ||
      pathname.startsWith('/dev/') ||
      pathname === '/health' ||
      pathname.startsWith('/v1/')
    ) {
      return apiFetch(req);
    }

    // Fallback: serve built SPA assets from apps/web/dist
    return serveWebAsset(req);
  },
  websocket: {
    open(socket) {
      if (socket.data.kind === 'pickup-queues')
        pickupQueueSocketHandlers.open(socket as ServerWebSocket<PickupQueueSocketData>);
      else communicationSocketHandlers.open(socket as ServerWebSocket<CommunicationSocketData>);
    },
    message(socket, message) {
      if (socket.data.kind === 'pickup-queues')
        return pickupQueueSocketHandlers.message(
          socket as ServerWebSocket<PickupQueueSocketData>,
          message,
        );
      return communicationSocketHandlers.message(
        socket as ServerWebSocket<CommunicationSocketData>,
        message,
      );
    },
    close(socket) {
      if (socket.data.kind === 'pickup-queues')
        pickupQueueSocketHandlers.close(socket as ServerWebSocket<PickupQueueSocketData>);
      else communicationSocketHandlers.close(socket as ServerWebSocket<CommunicationSocketData>);
    },
  },
  development: process.env.NODE_ENV !== 'production' && {
    hmr: true,
    console: true,
  },
});

devLogger.info(`🚀 Server running at ${server.url}`);
startServerLifecycle(server);

// Sends errors and a heartbeat to Oryx Monitor when ERROR_MONITOR_URL/KEY are set.
installProcessErrorHandlers();
