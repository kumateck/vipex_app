import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { canEditSecondReceiver } from '@/shared/shipments/second-receiver';
import type { ParcelFullDetails } from '@/features/operations/parcel/api/parcel.api';
import { ParcelSecondReceiverDialog } from '@/features/operations/parcel/dialogs';
import { useParcelSecondReceiver } from '@/features/operations/parcel/hooks';

export function ParcelSecondReceiverAction({
  details,
  onSaved,
}: {
  details: ParcelFullDetails;
  onSaved: () => void;
}) {
  const branchId = useAuthStore((state) => state.user?.branch?.id);
  const action = useParcelSecondReceiver(onSaved);
  const { parcel, summary } = details;
  if (
    !summary ||
    !action.canManage ||
    parcel.isDeleted ||
    parcel.destinationId !== branchId ||
    !canEditSecondReceiver(parcel.status)
  )
    return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          action.open({
            id: parcel.id,
            bookingCode: parcel.bookingCode,
            status: parcel.status,
            receiverName: summary.receiverName ?? null,
            receiverPhone: summary.receiverPhone ?? null,
            secondReceiverName: summary.secondReceiverName,
            secondReceiverPhone: summary.secondReceiverPhone,
          })
        }
      >
        Add or change second receiver
      </Button>
      {action.parcel ? <ParcelSecondReceiverDialog state={action} /> : null}
    </>
  );
}
