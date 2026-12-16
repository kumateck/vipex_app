import type { RiderDoorstepRecord } from '@mobile/types/parcels';
import type { DeliveryHandoverInput } from '../types';

export function getRiderHandoverReceiver(
  target: 'main' | 'second',
  delivery: RiderDoorstepRecord,
): {
  error: string | null;
  input: Pick<DeliveryHandoverInput, 'handoverTarget' | 'secondReceiverId'>;
} {
  if (target === 'main') return { error: null, input: { handoverTarget: 'main' } };
  if (!delivery.secondReceiverId || delivery.secondReceiverId === delivery.receiverId)
    return {
      error: 'Select a saved second receiver before confirming their handover.',
      input: { handoverTarget: 'second' },
    };
  return {
    error: null,
    input: { handoverTarget: 'second', secondReceiverId: delivery.secondReceiverId },
  };
}
