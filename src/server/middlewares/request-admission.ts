import {
  getActiveWorkload,
  recordAdmission,
  recordAdmissionRejection,
  type Workload,
} from '@/server/services/observability/runtime-performance';
import { positiveEnvInteger } from '@/server/utils/positive-env-integer';

const selfServicePrefix = '/v1/self-service';
const publicSelfServiceReads =
  /^\/(branches\/[^/]+|customers\/lookup|destinations\/(branches|locations))$/;

export function classifyWorkload(method: string, pathname: string): Workload {
  const path = pathname.replace(/\/+$/, '');
  if (path.startsWith(`${selfServicePrefix}/`)) {
    const suffix = path.slice(selfServicePrefix.length);
    if (
      (method === 'POST' && (suffix === '/sessions' || suffix === '/drafts')) ||
      ((method === 'GET' || method === 'HEAD') && publicSelfServiceReads.test(suffix))
    ) {
      return 'publicSelfService';
    }
  }
  if (path === '/v1/reports' || path.startsWith('/v1/reports/')) return 'reports';
  return 'other';
}

function overloadResponse(request: Request) {
  const requestId = crypto.randomUUID();
  const headers = new Headers({
    'retry-after': '2',
    'cache-control': 'no-store',
    'x-request-id': requestId,
  });
  const origin = request.headers.get('origin');
  if (origin) {
    headers.set('access-control-allow-origin', origin);
    headers.set('access-control-allow-credentials', 'true');
    headers.set('access-control-expose-headers', 'Retry-After, X-Request-Id');
    headers.set('vary', 'Origin');
  }
  return Response.json(
    {
      error: {
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
        message: 'This service is busy. Please retry shortly.',
        requestId,
      },
    },
    { status: 503, headers },
  );
}

const resolveLimit = (name: string) =>
  positiveEnvInteger(process.env, name, { defaultValue: 0, min: 0, max: 1000 });
const defaultLimits = {
  publicSelfService: resolveLimit('APP_PUBLIC_SELF_SERVICE_MAX_IN_FLIGHT'),
  reports: resolveLimit('APP_REPORT_MAX_IN_FLIGHT'),
  other: resolveLimit('APP_OTHER_MAX_IN_FLIGHT'),
};

export function withRequestAdmission(
  handle: (request: Request) => Response | Promise<Response>,
  limits: Record<Workload, number> = defaultLimits,
) {
  return async (request: Request) => {
    const pathname = new URL(request.url).pathname;
    if (request.method === 'OPTIONS' || !pathname.startsWith('/v1/')) return handle(request);
    const workload = classifyWorkload(request.method, pathname);
    if (limits[workload] > 0 && getActiveWorkload(workload) >= limits[workload]) {
      recordAdmissionRejection(workload);
      return overloadResponse(request);
    }
    const finish = recordAdmission(workload);
    let status = 500;
    try {
      const response = await handle(request);
      status = response.status;
      return response;
    } finally {
      finish(status);
    }
  };
}
