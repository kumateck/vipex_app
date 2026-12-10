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

/** Confirms ending a cashier session with the preloaded expected total received. */
export function CloseCashierSessionDialog(props: {
  open: boolean;
  closingBalance: string;
  isClosing: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => {
        if (!open) props.onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Close Cashier Session</DialogTitle>
          <DialogDescription>
            System preloads the expected total received for this cashier type. Confirm to end the
            session.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="sessions-page-closing-balance">Expected Total Received (GHS)</Label>
          <Input
            id="sessions-page-closing-balance"
            inputMode="decimal"
            value={props.closingBalance}
            readOnly
          />
        </div>
        <DialogFooter>
          <Button variant="outline" type="button" onClick={props.onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={props.onConfirm} disabled={props.isClosing}>
            {props.isClosing ? 'Closing...' : 'Close Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
