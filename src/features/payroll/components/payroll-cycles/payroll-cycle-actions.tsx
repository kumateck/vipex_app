import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { RowActionsCell } from '@/shared/datatable';
import type { PayrollCycle } from '../../api/payroll.api';
import { cycleActionAllowed, type CycleAction } from '../../utils/payroll-status';

const BUTTONS: {
  action: CycleAction;
  label: string;
  variant: 'outline' | 'default' | 'secondary';
}[] = [
  { action: 'run', label: 'Run', variant: 'outline' },
  { action: 'approve', label: 'Approve', variant: 'default' },
  { action: 'journalize', label: 'Journalize', variant: 'secondary' },
  { action: 'reverse', label: 'Reverse', variant: 'outline' },
  { action: 'reopen', label: 'Reopen', variant: 'outline' },
];

/**
 * Row actions for a payroll cycle: the first action its status allows as a button, the other
 * allowed actions, payslips and inputs in the ⋮ menu. Same status rules as before.
 */
export const PayrollCycleActions = memo(function PayrollCycleActions({
  cycle,
  busy,
  onAction,
  onViewPayslips,
}: {
  cycle: PayrollCycle;
  busy: Record<CycleAction, boolean>;
  onAction: (action: CycleAction, cycle: PayrollCycle) => void;
  onViewPayslips: (id: string) => void;
}) {
  const allowed = BUTTONS.filter(({ action }) => cycleActionAllowed(action, cycle));
  const [main, ...rest] = allowed;
  return (
    <RowActionsCell
      label="Payroll cycle actions"
      primary={
        main ? (
          <Button
            variant={main.variant}
            size="sm"
            disabled={busy[main.action]}
            onClick={() => onAction(main.action, cycle)}
          >
            {main.label}
          </Button>
        ) : null
      }
      actions={[
        ...rest.map(({ action, label }) => ({
          label,
          disabled: busy[action],
          destructive: action === 'reverse',
          onSelect: () => onAction(action, cycle),
        })),
        { label: 'View payslips', onSelect: () => onViewPayslips(cycle.id) },
        { label: 'Inputs', href: `/payroll/inputs?cycleId=${cycle.id}` },
      ]}
    />
  );
});
