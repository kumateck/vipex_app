import { API_BASE_URL_CANDIDATES, getActiveApiBaseUrl } from '@mobile/lib/api-base-url';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';

export type ApiProbeResult = {
  apiBaseUrl: string;
  healthUrl: string;
  ok: boolean;
  status: number | null;
  latencyMs: number;
  error: string | null;
};

function toRootUrlFromV1(baseV1Url: string) {
  try {
    const parsed = new URL(baseV1Url);
    parsed.pathname = parsed.pathname.replace(/\/v1\/?$/, '');
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return baseV1Url.replace(/\/v1\/?$/, '');
  }
}

async function probeHealth(
  healthUrl: string,
): Promise<Omit<ApiProbeResult, 'apiBaseUrl' | 'healthUrl'>> {
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(healthUrl, { method: 'GET', signal: controller.signal });
    clearTimeout(timeout);
    return {
      ok: res.ok,
      status: res.status,
      latencyMs: Date.now() - started,
      error: null,
    };
  } catch (error) {
    clearTimeout(timeout);
    const isAbort =
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      (error as { name?: string }).name === 'AbortError';
    return {
      ok: false,
      status: null,
      latencyMs: Date.now() - started,
      error: isAbort ? 'timeout' : getMobileErrorMessage(error, '') || 'network_error',
    };
  }
}

/** Calls /health on every API base URL the app knows. */
export async function runApiDiagnostics(): Promise<{
  activeApiBaseUrl: string;
  probes: ApiProbeResult[];
}> {
  const probes: ApiProbeResult[] = [];
  for (const apiBaseUrl of API_BASE_URL_CANDIDATES) {
    const healthUrl = `${toRootUrlFromV1(apiBaseUrl)}/health`;
    probes.push({ apiBaseUrl, healthUrl, ...(await probeHealth(healthUrl)) });
  }
  return { activeApiBaseUrl: getActiveApiBaseUrl(), probes };
}
