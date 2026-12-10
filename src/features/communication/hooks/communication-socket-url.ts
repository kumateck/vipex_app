export const SOCKET_ENDPOINT_PATH = '/v1/communication/ws';

export function toSocketBaseUrl(candidate: string, origin = 'http://localhost'): string | null {
  const normalizedCandidate = candidate.trim();
  if (!normalizedCandidate) return null;

  try {
    const baseUrl = new URL(normalizedCandidate, origin);
    baseUrl.protocol =
      baseUrl.protocol === 'https:' || baseUrl.protocol === 'wss:' ? 'wss:' : 'ws:';
    baseUrl.pathname = baseUrl.pathname.includes(SOCKET_ENDPOINT_PATH)
      ? baseUrl.pathname
      : SOCKET_ENDPOINT_PATH;
    baseUrl.search = '';
    return baseUrl.toString();
  } catch {
    return null;
  }
}

/** Every configured endpoint (comma-separated values allowed), deduplicated, with the token. */
export function buildSocketUrls(input: {
  candidates: ReadonlyArray<unknown>;
  origin: string;
  token: string;
  pickupQueue: boolean;
}): string[] | null {
  const urls = new Set<string>();
  for (const raw of input.candidates) {
    if (typeof raw !== 'string') continue;
    for (const candidate of raw.split(',')) {
      const base = toSocketBaseUrl(candidate, input.origin);
      if (!base) continue;
      const url = new URL(base);
      url.searchParams.set('token', input.token);
      if (input.pickupQueue) url.searchParams.set('channel', 'pickup-queues');
      urls.add(url.toString());
    }
  }
  return urls.size ? [...urls] : null;
}
