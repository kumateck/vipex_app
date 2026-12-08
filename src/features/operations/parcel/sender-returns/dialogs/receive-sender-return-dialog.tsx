import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SenderReturnRow } from '@/shared/shipments/sender-return';
import { useSenderReturnArrival } from '../hooks/use-sender-return-arrival';

const money = (value: number) => `GHS ${(value / 100).toFixed(2)}`;

export function ReceiveSenderReturnDialog({
  row,
  canAddReturnCharge,
  busy,
  onClose,
  onSubmit,
}: {
  row: SenderReturnRow;
  canAddReturnCharge: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (evidence: { returnTag: string; additionalReturnChargePsw?: number }) => Promise<void>;
}) {
  const canAddCharge = canAddReturnCharge && !row.isReturnChargeExempt;
  const form = useSenderReturnArrival(row.returnFeePsw, canAddCharge);
  const chargeInput = useRef<HTMLInputElement>(null);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receive at Source</DialogTitle>
          <DialogDescription>
            {row.bookingCode} · {row.senderName}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy && form.canSubmit) void onSubmit(form.evidence);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="receive-return-tag">Scan or enter the parcel’s return tag</Label>
            <Input
              id="receive-return-tag"
              value={form.returnTag}
              maxLength={64}
              disabled={busy}
              onChange={(event) => form.setReturnTag(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !canAddCharge) return;
                event.preventDefault();
                chargeInput.current?.focus();
              }}
            />
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt>Existing return charge</dt>
              <dd>{money(row.returnFeePsw)}</dd>
            </div>
          </dl>
          {canAddCharge ? (
            <div className="space-y-2">
              <Label htmlFor="source-return-charge">Additional return charge (GHS, optional)</Label>
              <Input
                id="source-return-charge"
                ref={chargeInput}
                inputMode="decimal"
                placeholder="0.00"
                value={form.charge}
                disabled={busy}
                aria-invalid={Boolean(form.chargeError)}
                aria-describedby="source-return-charge-feedback"
                onChange={(event) => form.setCharge(event.target.value)}
              />
              <p
                id="source-return-charge-feedback"
                className={
                  form.chargeError ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'
                }
              >
                {form.chargeError ??
                  `Total return charge due at handover is ${money(form.totalChargePsw)}.`}
              </p>
            </div>
          ) : row.isReturnChargeExempt ? (
            <p className="text-sm text-muted-foreground">
              This parcel is exempt from return charges.
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !form.canSubmit}>
              {busy ? 'Confirming Arrival…' : 'Confirm Arrival'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
