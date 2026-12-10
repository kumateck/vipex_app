import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTimeTZ } from '@/lib/date';
import { CallSenderBadge } from '@/features/operations/parcel/components/call-sender-badge';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import type { OtpApprovalQueueItem } from '@/shared/shipments/receiver-otp-exception';

type Select = (parcel: OtpApprovalQueueItem, trigger: HTMLButtonElement) => void;

/** Booking | Recipient | Destination | OTP (Requested, Status) | Action. */
export function useOtpApprovalColumns(onSelect: Select) {
  return useMemo<VxColumnDef<OtpApprovalQueueItem>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Booking',
                value: row.original.bookingCode,
                strong: true,
                adornment: <CallSenderBadge callSender={row.original.callSender} />,
              },
              { label: 'Tracking', value: row.original.trackingCode },
            ]}
          />
        ),
      },
      {
        id: 'recipient',
        header: 'Recipient',
        cell: ({ row }) =>
          row.original.otpTarget === 'second'
            ? row.original.secondReceiverNameSnapshot || 'Second receiver'
            : row.original.receiverNameSnapshot || 'Main receiver',
      },
      {
        id: 'destination',
        header: 'Destination',
        cell: ({ row }) => (
          <div>
            {row.original.destinationName}
            <ParcelPickupOffice
              parcel={row.original}
              className="text-muted-foreground text-xs"
              showLabel={false}
            />
          </div>
        ),
      },
      {
        id: 'otp',
        header: 'OTP',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Requested', value: formatDateTimeTZ(row.original.otpRequestedAt) },
              {
                label: 'Status',
                value: (
                  <Badge variant={row.original.otpExpired ? 'outline' : 'secondary'}>
                    {row.original.otpExpired ? 'Expired' : 'Awaiting verification'}
                  </Badge>
                ),
              },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            aria-label={`Authorize without OTP for ${row.original.bookingCode}`}
            onClick={(event) => onSelect(row.original, event.currentTarget)}
          >
            Authorize without OTP
          </Button>
        ),
      },
    ],
    [onSelect],
  );
}
