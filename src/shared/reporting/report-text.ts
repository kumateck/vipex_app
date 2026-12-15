// Some historical descriptions interpolate database keys directly into text.
const internalKey =
  /\b(?:[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}|(?=[a-z0-9]*\d)[a-z][a-z0-9]{23}|c[a-z0-9]{24})\b/g;

export function reportText(value: string | null | undefined) {
  return value?.replace(internalKey, '—') || '-';
}
