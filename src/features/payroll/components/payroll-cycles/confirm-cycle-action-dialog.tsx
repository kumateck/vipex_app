import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { PayrollCycle } from '../../api/payroll.api';
import { CYCLE_ACTION_CONFIRM, type CycleAction } from '../../utils/payroll-status';

/** Confirmation before approving, posting, reversing or reopening a payroll cycle. */
export function ConfirmCycleActionDialog({
  pending,
  onCancel,
  onConfirm,
}: {
  pending: { action: CycleAction; cycle: PayrollCycle } | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const copy = pending ? CYCLE_ACTION_CONFIRM[pending.action] : undefined;
  return (
    <AlertDialog open={Boolean(copy)} onOpenChange={(open) => (open ? null : onCancel())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{copy?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="text-foreground font-medium">{pending?.cycle.name}</span>
            {pending?.cycle.payrollGroupName ? ` (${pending.cycle.payrollGroupName})` : ''}.{' '}
            {copy?.body}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={copy?.destructive ? 'destructive' : 'default'}
            onClick={onConfirm}
          >
            {copy?.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
