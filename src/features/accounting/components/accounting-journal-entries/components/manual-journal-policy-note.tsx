import { formatMoney } from '../../accounting-shared';
import type { useManualJournalEntryForm } from '../hooks/use-manual-journal-entry-form';

/** The manual journal approval policy that applies to the entry being posted. */
export function ManualJournalPolicyNote({
  policy,
  canApprove,
}: {
  policy: ReturnType<typeof useManualJournalEntryForm>['policy'];
  canApprove: boolean;
}) {
  return (
    <div className="space-y-1 text-sm">
      <p>
        Threshold: {policy ? formatMoney(policy.amountLimitPsw) : 'Not configured'}{' '}
        {policy?.configured ? `(${policy.policyCode})` : '(no manual entry policy configured)'}
      </p>
      <p className="text-muted-foreground">
        Auto authorize below threshold:{' '}
        <strong>{policy?.autoAuthorizeBelowThreshold ? 'Enabled' : 'Disabled (queue all)'}</strong>
      </p>
      <p className="text-muted-foreground">
        Above threshold always goes for approval:{' '}
        <strong>{canApprove ? 'You can approve from queue' : 'Approver required'}</strong>
      </p>
    </div>
  );
}
