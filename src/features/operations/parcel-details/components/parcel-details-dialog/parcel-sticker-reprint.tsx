import { ParcelStatus } from '@/db/schemas/enums';
import type { ParcelFullDetails } from '@/features/operations/parcel/api/parcel.api';
import { ParcelStickerActions } from '@/features/operations/parcel/components/parcel-sticker-actions';
import { useAuthStore } from '@/stores/auth-store';

export function ParcelStickerReprint({ details }: { details: ParcelFullDetails }) {
  const branchId = useAuthStore((state) => state.user?.branch?.id);
  const { parcel, summary } = details;
  if (
    !summary ||
    parcel.isDeleted ||
    parcel.status === ParcelStatus.CANCELLED ||
    (branchId !== parcel.sourceId && branchId !== parcel.destinationId)
  )
    return null;

  return (
    <ParcelStickerActions
      mode="reprint"
      triggerLabel="Reprint sticker"
      stickerOnly
      data={{
        bookingCode: parcel.bookingCode,
        trackingCode: parcel.trackingCode,
        parcelDetails: parcel.parcelDetails,
        senderName: summary.senderName ?? '-',
        senderTelephone: summary.senderPhone ?? '-',
        senderTelephone2: summary.senderPhone2,
        receiverName: summary.receiverName ?? '-',
        receiverTelephone: summary.receiverPhone ?? '-',
        receiverTelephone2: summary.receiverPhone2,
        sourceBranchName: summary.sourceName,
        destinationBranchName: summary.destinationName ?? '-',
        destinationLocationName: summary.pickupLocationName ?? '-',
        callSender: parcel.callSender,
        homeDeliveryRequested: parcel.homeDeliveryRequested,
        totalChargeCedis: parcel.chargePsw / 100,
        senderPaidCedis: 0,
        receiverToPayCedis: parcel.plannedToBePaidPsw / 100,
        issuedAt: new Date().toISOString(),
      }}
    />
  );
}
