import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ReturnReceiptArtwork } from '../components/sender-return-receipt';
import { useGetSenderReturnReceiptQuery } from '../services/sender-returns.api';
import { usePrintSenderReturnReceipt } from '../hooks/use-print-sender-return-receipt';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';

export function SenderReturnReceiptDialog({
  parcelId,
  duplicate,
  onClose,
}: {
  parcelId: string;
  duplicate: boolean;
  onClose: () => void;
}) {
  const query = useGetSenderReturnReceiptQuery(parcelId, { refetchOnMountOrArgChange: true });
  const receipt = query.isError || query.isFetching ? undefined : query.currentData;
  const print = usePrintSenderReturnReceipt(receipt);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Return Payment Receipt</DialogTitle>
          <DialogDescription>
            {receipt
              ? `Booking ${receipt.bookingCode} · ${receipt.senderName}`
              : 'View the cash recorded for this return.'}
          </DialogDescription>
        </DialogHeader>
        {query.isFetching ? <p role="status">Loading receipt…</p> : null}
        {query.isError ? (
          <div role="alert" className="space-y-2">
            <p>{getErrorMessage(query.error, 'Could not load the return receipt.')}</p>
            <Button variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </div>
        ) : null}
        {receipt ? (
          <>
            <p className="font-semibold">
              Total cash paid · GH₵{' '}
              {((receipt.principalPsw + receipt.returnFeePsw) / 100).toFixed(2)}
            </p>
            <div aria-hidden="true" style={{ position: 'fixed', left: '-10000px', top: 0 }}>
              <div ref={print.contentRef}>
                <ReturnReceiptArtwork receipt={receipt} paper={print.paper} duplicate={duplicate} />
              </div>
            </div>
          </>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button disabled={!receipt || print.printing} onClick={() => void print.print()}>
            {duplicate ? 'Reprint Receipt' : 'Print Receipt'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
