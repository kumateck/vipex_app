/**
 * Socket URL helpers built on plain strings. React Native's URL class adds a trailing slash
 * ("/v1/communication/ws/") that the server does not route, and it cannot remove query
 * parameters, so it is not used for socket URLs.
 */
export const COMMUNICATION_SOCKET_PATH = '/v1/communication/ws';

const URL_PARTS = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/i;
const SECRET_PARAMS = new Set(['token', 'access_token']);

/** ws(s)://host/…/v1/communication/ws from an http(s) or ws(s) address; null if not a URL. */
export function socketBaseUrl(raw: string | null | undefined): string | null {
  const match = URL_PARTS.exec(raw?.trim() ?? '');
  if (!match) return null;
  const [, scheme, host, path = ''] = match;
  const secure = /^(https|wss)$/i.test(scheme!);
  const at = path.indexOf(COMMUNICATION_SOCKET_PATH);
  const socketPath =
    at >= 0 ? path.slice(0, at + COMMUNICATION_SOCKET_PATH.length) : COMMUNICATION_SOCKET_PATH;
  return `${secure ? 'wss' : 'ws'}://${host}${socketPath}`;
}

function queryPairs(query: string) {
  return query
    .replace(/^\?/, '')
    .split('&')
    .filter(Boolean)
    .map((pair) => {
      const eq = pair.indexOf('=');
      return eq < 0 ? [pair, ''] : [pair.slice(0, eq), pair.slice(eq + 1)];
    }) as [string, string][];
}

function decodeKey(key: string) {
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
}

/** The URL with these query values set (any earlier token is replaced). */
export function withQuery(url: string, values: Record<string, string>): string {
  const [base = '', query = ''] = url.split('?', 2);
  const keep = queryPairs(query).filter(
    ([key]) => !(decodeKey(key) in values) && !SECRET_PARAMS.has(decodeKey(key)),
  );
  const added = Object.entries(values).map(
    ([key, value]) => [encodeURIComponent(key), encodeURIComponent(value)] as [string, string],
  );
  const pairs = [...keep, ...added];
  return pairs.length ? `${base}?${pairs.map(([k, v]) => `${k}=${v}`).join('&')}` : base;
}

/** The URL without sign-in tokens, safe to log. */
export function withoutSecrets(url: string): string {
  const [base = '', query = ''] = url.split('?', 2);
  const pairs = queryPairs(query).filter(([key]) => !SECRET_PARAMS.has(decodeKey(key)));
  return pairs.length ? `${base}?${pairs.map(([k, v]) => `${k}=${v}`).join('&')}` : base;
}

/** True when the URL already carries a sign-in token. */
export function hasToken(url: string): boolean {
  const query = url.split('?', 2)[1] ?? '';
  return queryPairs(query).some(([key]) => SECRET_PARAMS.has(decodeKey(key)));
}
