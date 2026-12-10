import type { ReceiverCashierView } from './receiver-cashier-tabs';

/** Page description for the receiver cashier tab and mode. */
export function receiverCashierDescription(args: {
  view: ReceiverCashierView;
  isDelivered: boolean;
  isPickupQueueEnabled: boolean;
}) {
  if (args.view === 'returns') {
    return 'Collect outstanding charges and hand returned parcels to their original senders.';
  }
  if (args.view === 'return-receipts') {
    return 'Find payments received for parcels handed back to their original senders.';
  }
  if (args.isDelivered) {
    return 'Search delivered office parcels at this branch and reprint the receiver receipt.';
  }
  return args.isPickupQueueEnabled
    ? 'Receiver-pay parcels awaiting payment collection and office handover.'
    : 'Search for a receiver-pay parcel to collect payment and complete handover at this branch.';
}
