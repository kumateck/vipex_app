import { logger } from '@/server/utils/logger';
import { positiveEnvInteger } from '@/server/utils/positive-env-integer';
import { sweepExpiredSelfServiceBatch } from './expiry-cleanup.repository';

export function startSelfServiceDraftExpirySweep() {
  const intervalMs =
    positiveEnvInteger(process.env, 'SELF_SERVICE_CLEANUP_INTERVAL_SECONDS', {
      defaultValue: 60,
      min: 10,
      max: 3600,
    }) * 1000;
  const batchSize = positiveEnvInteger(process.env, 'SELF_SERVICE_CLEANUP_BATCH_SIZE', {
    defaultValue: 250,
    max: 2000,
  });
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Promise<void>;

  async function run() {
    const startedAt = performance.now();
    try {
      const result = await sweepExpiredSelfServiceBatch(batchSize);
      if (result && (result.drafts || result.purged || result.sessions)) {
        logger.info(
          { ...result, durationMs: Math.round(performance.now() - startedAt) },
          'self-service-cleanup',
        );
      }
    } catch (error) {
      logger.warn(
        { code: error instanceof Error && 'code' in error ? error.code : undefined },
        'self-service-cleanup-failed',
      );
    } finally {
      if (!stopped) {
        timer = setTimeout(() => {
          pending = run();
        }, intervalMs);
        (timer as unknown as { unref?: () => void }).unref?.();
      }
    }
  }

  pending = run();
  return async () => {
    stopped = true;
    clearTimeout(timer);
    await pending;
  };
}
