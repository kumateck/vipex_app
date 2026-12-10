import { serve } from 'bun';
import { apiFetch } from '../../src/server/app';
import { logger as devLogger } from '../../src/server/utils/logger';
import { startServerLifecycle } from '../../src/server/services/observability/runtime-lifecycle';
import {
  communicationSocketHandlers,
  upgradeCommunicationSocket,
} from '../../src/server/features/communication/realtime';

const server = serve({
  port: Number(process.env.PORT ?? 8080),
  idleTimeout: 60,
  async fetch(req, server) {
    const { pathname } = new URL(req.url);

    // Mobile builds up to 2026-12 open the socket with a trailing slash.
    if (pathname === '/v1/communication/ws' || pathname === '/v1/communication/ws/') {
      return await upgradeCommunicationSocket(req, server);
    }

    if (
      pathname === '/docs' ||
      pathname.startsWith('/docs/') ||
      pathname.startsWith('/dev/') ||
      pathname === '/health' ||
      pathname.startsWith('/v1/')
    ) {
      return apiFetch(req);
    }

    return new Response('Not found', { status: 404 });
  },
  websocket: communicationSocketHandlers,
  development: process.env.NODE_ENV !== 'production' && {
    hmr: true,
    console: true,
  },
});

devLogger.info(`Backend running at ${server.url}`);
startServerLifecycle(server);
