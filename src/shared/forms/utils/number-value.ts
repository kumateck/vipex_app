/** Input text to the stored number: empty is `null`; anything unparsable stays as text for Zod. */
export function parseNumberInput(raw: string): number | string | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : raw;
}

export function formatNumberInput(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

/**
 * Currency input text to the stored decimal string: digits, one point, at most two decimals.
 * Money never passes through a float in the form; the feature converts to pesewas on submit.
 */
export function sanitizeCurrencyInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const point = cleaned.indexOf('.');
  if (point === -1) return cleaned;
  const whole = cleaned.slice(0, point);
  const decimals = cleaned
    .slice(point + 1)
    .replaceAll('.', '')
    .slice(0, 2);
  return `${whole || '0'}.${decimals}`;
}
