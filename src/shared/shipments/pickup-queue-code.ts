export function normalizePickupQueueCode(value?: string | null) {
  const code = value?.trim().toUpperCase();
  return code && /^[PT]-\d{2}-\d{2}-\d+$/.test(code) ? code : null;
}
