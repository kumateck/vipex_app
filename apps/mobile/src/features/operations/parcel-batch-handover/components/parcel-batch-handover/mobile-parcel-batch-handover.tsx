import { Text } from 'react-native';
import { AppText, Button, Card, PageHeader } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { BatchHandoverWorkflow } from '@/shared/shipments/parcel-batch-handover';
import { useMobileBatchHandover } from '../../hooks';
import { MobileBatchSelection } from './mobile-batch-selection';
import { MobileBatchVerification } from './mobile-batch-verification';

export function MobileParcelBatchHandover({
  workflow,
  onClose,
  onConfirmed,
  whatsappAvailable,
}: {
  workflow: BatchHandoverWorkflow;
  onClose: () => void;
  onConfirmed: () => void;
  whatsappAvailable: boolean;
}) {
  const { theme } = useAppearance();
  const flow = useMobileBatchHandover(workflow, onConfirmed);
  return (
    <>
      <PageHeader
        title="Hand over multiple parcels"
        subtitle={
          workflow === 'receiver-cashier'
            ? 'Collect the amount due and use one OTP and one signature for the selection.'
            : 'Search by receiver telephone and use one OTP and one signature for the selection.'
        }
      />
      {flow.completedCount ? (
        <Card>
          <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.success }}>
            {flow.completedCount} parcels marked as received.
          </Text>
          <Button title="Done" onPress={onClose} />
        </Card>
      ) : (
        <>
          <Button title="Back to parcels" variant="ghost" disabled={flow.busy} onPress={onClose} />
          {flow.error ? (
            <AppText accessibilityRole="alert" variant="subhead" tone="danger">
              {flow.error}
            </AppText>
          ) : null}
          {flow.busy ? (
            <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.textMuted }}>
              Working…
            </Text>
          ) : null}
          {flow.session ? (
            <MobileBatchVerification
              key={flow.session.id}
              flow={flow}
              session={flow.session}
              whatsappAvailable={whatsappAvailable}
            />
          ) : (
            <MobileBatchSelection flow={flow} whatsappAvailable={whatsappAvailable} />
          )}
        </>
      )}
    </>
  );
}
