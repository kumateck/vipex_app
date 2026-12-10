/** Already a full address (or a file on the phone) that can be loaded as is. */
const LOADABLE = /^(https?:|data:|file:|content:|blob:)/i;

/**
 * The server stores uploads with a path such as "/v1/uploads/object/…" (the web app loads it
 * from its own origin). The phone needs a full address, so the path is joined to the API's
 * root (the API base without its "/v1").
 */
export function absoluteMediaUrl(url: string, apiBaseUrl: string | null | undefined): string {
  const value = url.trim();
  if (!value || LOADABLE.test(value)) return value;
  const root = (apiBaseUrl ?? '').trim().replace(/\/+$/, '').replace(/\/v1$/, '');
  if (!root) return value;
  return `${root}${value.startsWith('/') ? '' : '/'}${value}`;
}
