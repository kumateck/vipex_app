import { lazy, Suspense, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { isHandoverSignature } from '@/shared/shipments/handover-signature';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';

const SignaturePad = lazy(() =>
  import('@/components/ui/handover-signature-pad').then(({ HandoverSignaturePad }) => ({
    default: HandoverSignaturePad,
  })),
);
const money = (value: number) => `GHS ${(value / 100).toFixed(2)}`;

export function SenderReturnDialog({
  row,
  view,
  busy,
  onClose,
  onSubmit,
}: {
  row: SenderReturnRow;
  view: SenderReturnView;
  busy: boolean;
  onClose: () => void;
  onSubmit: (evidence: { returnTag: string; signatureImage: string }) => Promise<void>;
}) {
  const [returnTag, setReturnTag] = useState('');
  const [signatureImage, setSignatureImage] = useState('');
  const [verified, setVerified] = useState(false);
  const incoming = view === 'incoming';
  const charged = view === 'cashier';
  const canSubmit = incoming
    ? Boolean(returnTag.trim())
    : verified && isHandoverSignature(signatureImage, true);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{incoming ? 'Receive at Source' : 'Deliver to Sender'}</DialogTitle>
          <DialogDescription>
            {row.bookingCode} · {row.senderName}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (busy || !canSubmit) return;
            void onSubmit({ returnTag, signatureImage });
          }}
        >
          {incoming ? (
            <div className="space-y-2">
              <Label htmlFor="receive-return-tag">Scan or enter the parcel’s return tag</Label>
              <Input
                id="receive-return-tag"
                value={returnTag}
                maxLength={64}
                onChange={(event) => setReturnTag(event.target.value)}
              />
            </div>
          ) : (
            <>
              {charged ? (
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt>To Be Paid balance</dt>
                    <dd>{money(row.principalPsw)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Extra return charge</dt>
                    <dd>{money(row.returnFeePsw)}</dd>
                  </div>
                  <div className="flex justify-between border-t pt-1 font-semibold">
                    <dt>Total cash to collect</dt>
                    <dd>{money(row.principalPsw + row.returnFeePsw)}</dd>
                  </div>
                </dl>
              ) : null}
              <div className="flex items-center gap-2">
                <Checkbox
                  id="verify-return-sender"
                  checked={verified}
                  onCheckedChange={(value) => setVerified(value === true)}
                />
                <Label htmlFor="verify-return-sender">
                  I verified the original sender’s identity
                </Label>
              </div>
              <Suspense fallback={<p>Loading signature pad…</p>}>
                <SignaturePad onChange={setSignatureImage} disabled={busy || !verified} />
              </Suspense>
            </>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !canSubmit}>
              {incoming
                ? 'Confirm Arrival'
                : charged
                  ? 'Record Cash and Deliver'
                  : 'Confirm Delivered to Sender'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
