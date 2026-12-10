import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { useInternalTransfersHistory } from './use-internal-transfers-history';

type Cancel = ReturnType<typeof useInternalTransfersHistory>['cancel'];

/** Inline cancel form shown under the history table for the chosen pending transfer. */
export function CancelTransferPanel({ cancel }: { cancel: Cancel }) {
  if (!cancel.transferId) return null;
  return (
    <div className="space-y-2 rounded-lg border p-4">
      <Label htmlFor="cancel-reason">Cancel Reason</Label>
      <Input
        id="cancel-reason"
        value={cancel.reason}
        onChange={(event) => cancel.setReason(event.target.value)}
        placeholder="Why is this transfer being cancelled?"
      />
      <div className="flex gap-2">
        <Button
          variant="destructive"
          onClick={() => void cancel.submit()}
          disabled={cancel.isCancelling}
        >
          {cancel.isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            cancel.setTransferId('');
            cancel.setReason('');
          }}
        >
          Close
        </Button>
      </div>
    </div>
  );
}
