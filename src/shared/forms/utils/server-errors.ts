import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';

/**
 * Field messages from the API error envelope `{ error: { details: { fields: ["/name: msg"] } } }`.
 * The server writes each validation issue as `path: message`; the path is a JSON pointer.
 */
export function readServerFieldErrors(error: unknown): Map<string, string> {
  const result = new Map<string, string>();
  for (const entry of readFieldEntries(error)) {
    const separator = entry.indexOf(': ');
    if (separator <= 0) continue;
    const name = entry.slice(0, separator).replace(/^\//, '').replaceAll('/', '.');
    const message = entry.slice(separator + 2).trim();
    if (name && message && !result.has(name)) result.set(name, message);
  }
  return result;
}

function readFieldEntries(error: unknown): string[] {
  const body = unwrapBody(error);
  const fields = (body as { error?: { details?: { fields?: unknown } } } | null)?.error?.details
    ?.fields;
  return Array.isArray(fields) ? fields.filter((item) => typeof item === 'string') : [];
}

/** RTK Query wraps the response body in `data`; `fetch` callers pass the body itself. */
function unwrapBody(error: unknown): unknown {
  if (error && typeof error === 'object' && 'data' in error)
    return (error as { data: unknown }).data;
  return error;
}

/** The banner message for a failed submit. */
export function readServerErrorMessage(error: unknown, fallback: string): string {
  return getErrorMessage(error, fallback);
}
