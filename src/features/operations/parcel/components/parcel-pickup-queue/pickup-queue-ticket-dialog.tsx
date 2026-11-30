import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import type { ParcelFullDetails, ParcelSearchRow } from '../../api/parcel.api';
import { formatCurrency, formatDateTime, getPaymentBucketLabel } from './parcel-pickup-queue-utils';

type PickupQueueTicketDialogProps = {
  open: boolean;
  parcel: ParcelSearchRow | null;
  parcelDetails: ParcelFullDetails | undefined;
  isPickupQueueEnabled: boolean;
  isCreatingQueue: boolean;
  sendSms: boolean;
  onSendSmsChange: (checked: boolean) => void;
  onClose: () => void;
  onGenerateQueueTicket: () => void;
  onSecondReceiver?: () => void;
};

export function PickupQueueTicketDialog({
  open,
  parcel,
  parcelDetails,
  isPickupQueueEnabled,
  isCreatingQueue,
  sendSms,
  onSendSmsChange,
  onClose,
  onGenerateQueueTicket,
  onSecondReceiver,
}: PickupQueueTicketDialogProps) {
  const ticket = parcelDetails?.pickupQueue;
  const today = new Date().toISOString().slice(0, 10);
  const hasQueueForToday = Boolean(
    ticket && !ticket.endedAt && ticket.queueDate.slice(0, 10) === today,
  );
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : null)}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Queue Ticket</DialogTitle>
        </DialogHeader>
        {!parcel ? null : (
          <div className="space-y-4">
            <div className="grid gap-2 text-sm">
              <p>
                <strong>Booking:</strong> {parcel.bookingCode}
              </p>
              <p>
                <strong>Receiver:</strong> {parcel.receiverName ?? '-'} (
                {parcel.receiverPhone ?? '-'})
              </p>
              <p>
                <strong>Parcel:</strong> {parcel.parcelDetails}
              </p>
              <p>
                <strong>Payment Type:</strong> {getPaymentBucketLabel(parcel)}
              </p>
              <p>
                <strong>Receiver Due:</strong> {formatCurrency(parcel.plannedToBePaidPsw)}
              </p>
            </div>

            {ticket && hasQueueForToday ? (
              <div className="rounded-md border bg-muted/40 p-6 text-center">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                  Queue Ticket
                </p>
                <p className="mt-4 text-7xl font-black tracking-tight">{ticket.queueCode}</p>
                <p className="mt-3 text-lg text-muted-foreground">Queue #{ticket.queueNumber}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Generated {formatDateTime(ticket.queuedAt)}
                </p>
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                Review the parcel details, then generate the queue ticket.
              </div>
            )}

            {!hasQueueForToday ? (
              <div className="flex items-center justify-between rounded-md border p-3">
                <Label htmlFor="queue-send-sms">Send SMS to receiver</Label>
                <Checkbox
                  id="queue-send-sms"
                  checked={sendSms}
                  onCheckedChange={(checked) => onSendSmsChange(checked === true)}
                />
              </div>
            ) : null}
          </div>
        )}
        <DialogFooter>
          {onSecondReceiver ? (
            <Button type="button" variant="outline" onClick={onSecondReceiver}>
              Add or change second receiver
            </Button>
          ) : null}
          <Button variant="outline" type="button" onClick={onClose}>
            Close
          </Button>
          {!hasQueueForToday ? (
            <Button
              onClick={onGenerateQueueTicket}
              disabled={isCreatingQueue || !isPickupQueueEnabled}
            >
              {parcelDetails?.pickupQueue ? 'Issue New Queue Number' : 'Issue Queue Number'}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
