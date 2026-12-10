import { getCacheStore } from '@/server/services/cache';
import { TooManyRequests } from '@/server/utils/http-error';

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 40;

function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

/** Per-IP budget for the public meeting endpoints (the join page polls the lobby). */
export function meetingPublicRateLimit() {
  return async ({ request }: { request: Request }) => {
    const count = await getCacheStore().incr(
      `rl:meeting-public:${clientIp(request)}`,
      WINDOW_SECONDS,
    );
    if (count > MAX_REQUESTS) throw TooManyRequests('Too many attempts. Please wait a moment.');
  };
}
