import { normalizePickupQueueCode } from '@/shared/shipments/pickup-queue-code';

export function buildQueueParcelLookup(term: string) {
  const parcelCode = normalizePickupQueueCode(term);
  return parcelCode ? { parcelCode } : { search: term.trim() };
}
