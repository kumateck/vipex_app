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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { Textarea } from '@/components/ui/textarea';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import { RESTORABLE_PARCEL_STATUSES } from '@/shared/shipments/reconciliation-restorable-statuses';
import type { ParcelReconciliationCaseRow } from '../../api/parcel.api';
import { AmountCorrectionSummary } from './amount-correction-summary';
import { isAmountCorrectionCase } from './undo-reconciliation-utils';
import { useUndoReconciliationCase } from './use-undo-reconciliation-case';

type UndoReconciliationCaseDialogProps = {
  reconciliationCase: ParcelReconciliationCaseRow | null;
  onClose: () => void;
  onUndone: () => Promise<unknown> | void;
};

export function UndoReconciliationCaseDialog({
  reconciliationCase,
  onClose,
  onUndone,
}: UndoReconciliationCaseDialogProps) {
  const undo = useUndoReconciliationCase({ reconciliationCase, onClose, onUndone });
  const isAmountCorrection = isAmountCorrectionCase(reconciliationCase);
  const voidedPayments = reconciliationCase?.voidedPaymentCount ?? 0;

  return (
    <Dialog open={Boolean(reconciliationCase)} onOpenChange={(open) => (!open ? onClose() : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Undo Reconciliation Case</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {isAmountCorrection
              ? 'This puts back the parcel amounts from before the correction. It is refused if the parcel has been paid since.'
              : 'This makes the parcel active again at its earlier status and puts it back on its consignment. If the parcel was rebooked, cancel the replacement booking first.'}
          </p>
          <p className="text-sm text-muted-foreground">
            Booking: <strong>{reconciliationCase?.bookingCode ?? '-'}</strong>
          </p>

          {isAmountCorrection && reconciliationCase ? (
            <AmountCorrectionSummary reconciliationCase={reconciliationCase} />
          ) : null}

          {undo.needsStatus ? (
            <div className="space-y-2">
              <Label htmlFor="undo-restore-status">Status to restore</Label>
              <Select
                value={undo.restoreStatus == null ? '' : String(undo.restoreStatus)}
                onValueChange={(value) => undo.setRestoreStatus(Number(value))}
              >
                <SelectTrigger id="undo-restore-status">
                  <SelectValue placeholder="Choose the parcel's status before the case" />
                </SelectTrigger>
                <SelectContent>
                  {RESTORABLE_PARCEL_STATUSES.map((status) => (
                    <SelectItem key={status} value={String(status)}>
                      {parcelStatusLabel(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                This case was executed before the earlier status was recorded. Check the parcel
                history (arrival, calls) and choose where it was.
              </p>
            </div>
          ) : null}

          {!isAmountCorrection && voidedPayments > 0 ? (
            <div className="flex items-start gap-2">
              <Checkbox
                id="undo-restore-payments"
                checked={undo.restorePayments}
                onCheckedChange={(checked) => undo.setRestorePayments(checked === true)}
              />
              <Label htmlFor="undo-restore-payments" className="font-normal leading-snug">
                Restore the {voidedPayments} voided payment{voidedPayments === 1 ? '' : 's'}. Leave
                this off if the money was refunded to the customer.
              </Label>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="undo-reason">Reason</Label>
            <Textarea
              id="undo-reason"
              rows={3}
              value={undo.reason}
              onChange={(event) => undo.setReason(event.target.value)}
              placeholder="Why this case was wrong (at least 3 characters)"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={undo.submit} disabled={!undo.canSubmit}>
            {undo.isLoading ? 'Undoing...' : 'Undo Case'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
