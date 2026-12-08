import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getSavedParcelCallOutcome } from '@/shared/notification-hub';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import type { ParcelSearchRow } from '../../api/parcel.api';
import type { ParcelStatusTableProps } from '../../types';

type Props = Pick<ParcelStatusTableProps, 'isSaving' | 'onCallOutcome' | 'onResendNotification'> & {
  parcel: ParcelSearchRow;
};

export function ParcelStatusRowActions({
  parcel,
  isSaving,
  onCallOutcome,
  onResendNotification,
}: Props) {
  const notificationOutcome = getSavedParcelCallOutcome(parcel);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          disabled={isSaving}
          aria-label={`Actions for ${parcel.bookingCode}`}
        >
          <EllipsisVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <ViewParcelDetailsMenuItem parcelId={parcel.id} />
        {notificationOutcome ? (
          <DropdownMenuItem onClick={() => onResendNotification(parcel)}>
            {notificationOutcome === 'arrival' ? 'Send arrival SMS' : 'Resend Notification'}
          </DropdownMenuItem>
        ) : null}
        {!parcel.callCenterCalledAt ? (
          <DropdownMenuItem onClick={() => onCallOutcome(parcel)}>Called</DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
