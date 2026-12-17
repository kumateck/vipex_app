import { useState } from 'react';
import { toast } from 'sonner';
import ThrowErrorMessage from '@/lib/throw-error';
import {
  type ParcelReconciliationCaseRow,
  useReverseParcelReconciliationCaseMutation,
} from '../../api/parcel.api';
import { undoNeedsRestoreStatus } from './undo-reconciliation-utils';

type Input = {
  reconciliationCase: ParcelReconciliationCaseRow | null;
  onClose: () => void;
  onUndone: () => Promise<unknown> | void;
};

/** Undo dialog state and submit; the dialog is keyed per case, so state starts fresh. */
export function useUndoReconciliationCase({ reconciliationCase, onClose, onUndone }: Input) {
  const [reverseCase, { isLoading }] = useReverseParcelReconciliationCaseMutation();
  const [reason, setReason] = useState('');
  const [restorePayments, setRestorePayments] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState<number | null>(null);
  const needsStatus = undoNeedsRestoreStatus(reconciliationCase);
  const canSubmit =
    !isLoading && reason.trim().length >= 3 && (!needsStatus || restoreStatus != null);

  const submit = async () => {
    if (!reconciliationCase || !canSubmit) return;
    try {
      const result = await reverseCase({
        id: reconciliationCase.id,
        reason: reason.trim(),
        restorePayments,
        restoreStatus: needsStatus ? restoreStatus : null,
      }).unwrap();
      toast.success(
        result.restoredAmounts
          ? 'Correction undone; original amounts restored'
          : 'Case undone; the parcel is active again',
      );
      onClose();
      await onUndone();
    } catch (error) {
      ThrowErrorMessage(error);
    }
  };

  return {
    reason,
    setReason,
    restorePayments,
    setRestorePayments,
    restoreStatus,
    setRestoreStatus,
    needsStatus,
    isLoading,
    canSubmit,
    submit,
  };
}
