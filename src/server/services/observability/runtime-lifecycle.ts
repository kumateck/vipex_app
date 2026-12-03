import { closeSql } from '@/db/config';
import { startSelfServiceDraftExpirySweep } from '@/server/features/self-service/expiry-sweep';
import { logger } from '@/server/utils/logger';
import { stopPerformanceSampling, startPerformanceSampling } from './runtime-performance';

export function startServerLifecycle(server: {
  stop(closeActiveConnections?: boolean): Promise<void>;
}) {
  const stopCleanup = startSelfServiceDraftExpirySweep();
  startPerformanceSampling();
  if (process.env.NODE_ENV !== 'production') return;

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    stopPerformanceSampling();
    const force = setTimeout(() => {
      void server.stop(true);
    }, 15_000);
    const deadline = setTimeout(() => process.exit(1), 27_000);
    try {
      await Promise.all([server.stop(false), stopCleanup()]);
    } finally {
      clearTimeout(force);
      await closeSql();
      clearTimeout(deadline);
    }
  };
  const handle = () => {
    if (stopping) return;
    shutdown()
      .then(() => process.exit(0))
      .catch(() => {
        logger.error('server-graceful-shutdown-failed');
        process.exit(1);
      });
  };
  process.on('SIGTERM', handle);
  process.on('SIGINT', handle);
}
