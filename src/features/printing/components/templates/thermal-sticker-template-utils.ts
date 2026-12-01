export function formatTelephones(primary?: string | null, secondary?: string | null) {
  return [primary, secondary]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value))
    .join(' / ');
}
