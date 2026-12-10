import type { usePickupOtpApproval } from '../../hooks/use-pickup-otp-approval';
import { AppText, Button, Card } from '@mobile/components/ui/v2';

export function PickupOtpExceptionSection({
  approval,
  disabled,
}: {
  approval: ReturnType<typeof usePickupOtpApproval>;
  disabled: boolean;
}) {
  return (
    <Card>
      {approval.approval ? (
        <AppText variant="footnote" weight="600" tone="muted">
          Admin approved handover without OTP until{' '}
          {new Date(approval.approval.expiresAt).toLocaleTimeString()}.
        </AppText>
      ) : approval.checked ? (
        <AppText variant="footnote" weight="600" tone="muted">
          No active admin approval for this collector.
        </AppText>
      ) : null}
      <Button
        title={approval.checking ? 'Checking…' : 'Check admin approval'}
        variant="secondary"
        disabled={disabled || approval.checking}
        onPress={() => void approval.check()}
      />
    </Card>
  );
}
