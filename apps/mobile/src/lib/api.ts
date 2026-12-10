import type { BranchSwitchChoice } from '@/shared/auth/branch-switch';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import {
  API_BASE_URL_CANDIDATES,
  getActiveApiBaseUrl,
  setActiveApiBaseUrl,
} from '@mobile/lib/api-base-url';
import { createRefreshCoordinator, runWithSessionRefresh } from '@mobile/lib/session-refresh';
import { reportMobileErrorToDiscord } from '@mobile/lib/mobile-error-reporter';
import type { LoginResponse, SessionState, TokenPair } from '@mobile/types/auth';
import { loadDeviceCredential } from '@mobile/lib/device-registration';

type RequestOptions = {
  path: string;
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | number | boolean | null | undefined>;
  timeoutMs?: number;
  /** Extra headers for one request, such as a call's answer key. */
  headers?: Record<string, string>;
};

export class ApiRequestError extends Error {
  status: number | null;
  url: string;
  details?: Record<string, unknown>;
  constructor(
    message: string,
    input: { status: number | null; url: string; details?: Record<string, unknown> },
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = input.status;
    this.url = input.url;
    this.details = input.details;
  }
}

function logMobileApiError(input: {
  method: string;
  path: string;
  url: string;
  activeBaseUrl: string;
  candidateBaseUrl: string;
  status?: number | null;
  message: string;
  responseBody?: unknown;
  attempt: number;
}) {
  const payload = {
    method: input.method,
    path: input.path,
    endpoint: input.url,
    status: input.status ?? null,
    message: input.message,
    responseBody: input.responseBody ?? null,
    activeBaseUrl: input.activeBaseUrl,
    candidateBaseUrl: input.candidateBaseUrl,
    attempt: input.attempt,
    at: new Date().toISOString(),
  };
  if (input.status && input.status >= 400 && input.status < 500) {
    console.info('[mobile-api] request rejected', payload);
  } else {
    console.error('[mobile-api] request failed', payload);
  }
  reportMobileErrorToDiscord({
    source: 'mobile-api',
    message: input.message,
    context: payload,
  });
}

function toQueryString(query?: RequestOptions['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || `${value}`.trim() === '') continue;
    params.set(key, String(value));
  }
  const raw = params.toString();
  return raw.length > 0 ? `?${raw}` : '';
}

async function request<T>(options: RequestOptions): Promise<T> {
  let lastError: Error | null = null;
  const method = options.method ?? 'GET';
  const credential = await loadDeviceCredential();

  let attempt = 0;
  for (const baseUrl of [
    getActiveApiBaseUrl(),
    ...API_BASE_URL_CANDIDATES.filter((u) => u !== getActiveApiBaseUrl()),
  ]) {
    attempt += 1;
    const targetUrl = `${baseUrl}${options.path}${toQueryString(options.query)}`;
    try {
      const controller = new AbortController();
      const timeoutMs = options.timeoutMs ?? 15000;
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      const response = await fetch(targetUrl, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-vipex-client': 'mobile',
          ...(credential
            ? { 'x-vipex-device-id': credential.id, 'x-vipex-device-secret': credential.secret }
            : {}),
          ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
          ...options.headers,
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const json = (await response.json().catch(() => null)) as {
        error?: { message?: string; details?: Record<string, unknown> } | string;
        message?: string;
        errors?: unknown;
      } | null;

      if (!response.ok) {
        const serverMessage = getMobileErrorMessage(json, 'Request failed');
        logMobileApiError({
          method,
          path: options.path,
          url: targetUrl,
          activeBaseUrl: getActiveApiBaseUrl(),
          candidateBaseUrl: baseUrl,
          status: response.status,
          message: serverMessage,
          responseBody: json,
          attempt,
        });
        const details =
          json?.error && typeof json.error === 'object' ? json.error.details : undefined;
        throw new ApiRequestError(`${serverMessage} (${response.status})`, {
          status: response.status,
          url: targetUrl,
          details,
        });
      }

      setActiveApiBaseUrl(baseUrl);
      return json as T;
    } catch (error) {
      if (error instanceof ApiRequestError) {
        lastError = error;
        continue;
      }
      const isAbort =
        typeof error === 'object' &&
        error !== null &&
        'name' in error &&
        (error as { name?: string }).name === 'AbortError';
      const message = isAbort
        ? 'Request timed out'
        : error instanceof Error && error.message.trim().length > 0
          ? error.message
          : 'Network request failed';
      logMobileApiError({
        method,
        path: options.path,
        url: targetUrl,
        activeBaseUrl: getActiveApiBaseUrl(),
        candidateBaseUrl: baseUrl,
        status: null,
        message,
        attempt,
      });
      lastError = new Error(message);
    }
  }

  throw lastError ?? new Error('Network request failed');
}

export function mobileApiGet<T>(input: {
  path: string;
  token: string;
  query?: RequestOptions['query'];
}): Promise<T> {
  return request<T>({
    path: input.path,
    token: input.token,
    query: input.query,
  });
}

export function mobileApiPost<T>(input: {
  path: string;
  token: string;
  body: unknown;
  timeoutMs?: number;
}): Promise<T> {
  return request<T>({ ...input, method: 'POST' });
}

export function mobileApiPut<T>(input: { path: string; token: string; body: unknown }): Promise<T> {
  return request<T>({ ...input, method: 'PUT' });
}

export function mobileApiPatch<T>(input: {
  path: string;
  token: string;
  body: unknown;
}): Promise<T> {
  return request<T>({
    path: input.path,
    method: 'PATCH',
    token: input.token,
    body: input.body,
  });
}

export function mobileApiDelete<T>(input: { path: string; token: string }): Promise<T> {
  return request<T>({ path: input.path, method: 'DELETE', token: input.token });
}

export async function login(email: string, password: string): Promise<SessionState> {
  const data = await request<LoginResponse>({
    path: '/auth/login',
    method: 'POST',
    body: { email, password },
  });

  const accessToken = data.tokens?.accessToken ?? data.accessToken ?? null;
  const refreshToken = data.tokens?.refreshToken ?? data.refreshToken ?? null;

  if (!accessToken || !refreshToken) {
    throw new Error('Login did not return valid tokens');
  }

  return {
    user: data.user,
    accessToken,
    refreshToken,
  };
}

export async function refreshToken(
  refreshTokenValue: string,
  switchBranch?: BranchSwitchChoice,
): Promise<TokenPair & { user?: SessionState['user'] }> {
  const data = await request<{ tokens: TokenPair; user?: SessionState['user'] }>({
    path: '/auth/refresh',
    method: 'POST',
    body: { refreshToken: refreshTokenValue, switchBranch },
  });

  return {
    accessToken: data.tokens.accessToken,
    refreshToken: data.tokens.refreshToken,
    user: data.user,
  };
}

const sessionRefresh = createRefreshCoordinator(refreshToken);

/** Forget the refresh tokens this app already swapped, for sign-out. */
export function forgetSessionRefreshes() {
  sessionRefresh.forget();
}

export function switchMobileSessionBranch(refreshTokenValue: string, choice: BranchSwitchChoice) {
  if (sessionRefresh.isRefreshing(refreshTokenValue)) {
    throw new Error('Your session is renewing. Try again.');
  }
  return sessionRefresh.refreshOnce(refreshTokenValue, choice);
}

export function authorizedRequestWithRefresh<T>(
  session: SessionState,
  run: (accessToken: string) => Promise<T>,
  updateSession: (next: SessionState) => Promise<void>,
): Promise<T> {
  return runWithSessionRefresh({
    session,
    run,
    updateSession,
    refreshOnce: (token) => sessionRefresh.refreshOnce(token),
  });
}

/** The shared request helper, for feature services outside this file. */
export const apiRequest = request;
