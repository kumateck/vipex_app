import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { FormSection } from '@/shared/layout';
import type { FleetComplianceOpsState } from '../../hooks/use-fleet-compliance-ops';
import { FleetPicker } from '../fleet-shared';

const days = (values: number[]) =>
  values.map((value) => ({ value: String(value), label: `${value} days` }));
const REACK = days([30, 90, 180, 365, 730]);
const ESCALATE = days([1, 2, 3, 5, 7, 14]);
const DUE_WITHIN = days([0, 7, 14, 30]);

type Props = Pick<
  FleetComplianceOpsState,
  | 'settings'
  | 'runReack'
  | 'runningReack'
  | 'runEscalation'
  | 'runningEscalation'
  | 'runFullAutomation'
  | 'runningAutomation'
>;

/** Manual job hooks with their day settings (same defaults: 365, 3 and 0 days). */
export const ComplianceOpsJobs = memo(function ComplianceOpsJobs(props: Props) {
  const { settings } = props;
  return (
    <FormSection
      title="Automation hooks"
      columns={3}
      actions={
        <>
          <Button variant="outline" onClick={props.runReack} disabled={props.runningReack}>
            Run re-ack reminder hook
          </Button>
          <Button
            variant="outline"
            onClick={props.runEscalation}
            disabled={props.runningEscalation}
          >
            Run escalation workflow
          </Button>
          <Button onClick={props.runFullAutomation} disabled={props.runningAutomation}>
            Run full automation
          </Button>
        </>
      }
    >
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs">Re-ack after</p>
        <FleetPicker
          label="Re-ack after days"
          placeholder="Re-ack after days"
          className="w-full"
          value={settings.reackDays}
          onChange={settings.setReackDays}
          options={REACK}
        />
      </div>
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs">Incident escalation after</p>
        <FleetPicker
          label="Incident escalation days"
          placeholder="Incident escalation days"
          className="w-full"
          value={settings.escalateDays}
          onChange={settings.setEscalateDays}
          options={ESCALATE}
        />
      </div>
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs">Maintenance due window</p>
        <FleetPicker
          label="Maintenance due window (days)"
          placeholder="Maintenance due window"
          className="w-full"
          value={settings.dueWithinDays}
          onChange={settings.setDueWithinDays}
          options={DUE_WITHIN}
        />
      </div>
    </FormSection>
  );
});
