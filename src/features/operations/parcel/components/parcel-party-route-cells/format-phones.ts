/** Primary and secondary telephone as one value, or "" when neither is set. */
export function formatPhones(primary?: string | null, secondary?: string | null) {
  return [primary, secondary].filter((value) => value?.trim()).join(' / ');
}
