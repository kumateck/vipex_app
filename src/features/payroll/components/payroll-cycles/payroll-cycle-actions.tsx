import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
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

/** Row actions for a payroll cycle, enabled by the same status rules as before. */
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
  return (
    <div className="flex justify-end gap-2">
      {BUTTONS.map(({ action, label, variant }) => (
        <Button
          key={action}
          variant={variant}
          size="sm"
          disabled={busy[action] || !cycleActionAllowed(action, cycle)}
          onClick={() => onAction(action, cycle)}
        >
          {label}
        </Button>
      ))}
      <Button variant="ghost" size="sm" onClick={() => onViewPayslips(cycle.id)}>
        View payslips
      </Button>
      <Button variant="ghost" size="sm" asChild>
        <Link to={`/payroll/inputs?cycleId=${cycle.id}`}>Inputs</Link>
      </Button>
    </div>
  );
});
