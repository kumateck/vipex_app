import { useState } from 'react';
import { AppButton } from '@mobile/components/ui/mobile';
import { useMobileStickerPrint } from '@mobile/features/parcel-create/hooks';
import type { ParcelFullDetails, ParcelSearchRow } from '@mobile/types/parcels';

export function ParcelStickerReprint({
  parcel,
  summary,
}: {
  parcel: ParcelFullDetails['parcel'];
  summary: ParcelSearchRow;
}) {
  const printer = useMobileStickerPrint();
  const [printing, setPrinting] = useState(false);
  const print = async () => {
    setPrinting(true);
    try {
      await printer.print({
        bookingCode: parcel.bookingCode,
        trackingCode: parcel.trackingCode,
        senderName: summary.senderName ?? '',
        senderPhone: [summary.senderPhone, summary.senderPhone2].filter(Boolean).join(' / '),
        receiverName: summary.receiverName ?? '',
        receiverPhone: [summary.receiverPhone, summary.receiverPhone2].filter(Boolean).join(' / '),
        sourceBranch: summary.sourceName,
        destinationBranch: summary.destinationName ?? '',
        destinationLocation: summary.pickupLocationName ?? '',
        parcelDetails: parcel.parcelDetails,
        amountCedis: parcel.plannedToBePaidPsw / 100,
        callSender: parcel.callSender,
        homeDeliveryRequested: parcel.homeDeliveryRequested,
        duplicate: true,
        copies: 1,
      });
    } finally {
      setPrinting(false);
    }
  };
  return printer.pendingLog ? (
    <AppButton
      title="Retry sticker print log"
      variant="plain"
      onPress={() => void printer.retryLog()}
    />
  ) : (
    <AppButton
      title="Reprint sticker"
      variant="secondary"
      loading={printing}
      disabled={printing}
      onPress={() => void print()}
    />
  );
}
