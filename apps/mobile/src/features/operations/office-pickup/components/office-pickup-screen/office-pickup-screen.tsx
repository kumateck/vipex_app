import { MobileParcelBatchHandover } from '@mobile/features/operations/parcel-batch-handover';
import { EmptyState, PageHeader, Screen } from '@mobile/components/ui/v2';
import { useCallback, useState } from 'react';
import { canCompleteOfficePickup } from '@mobile/lib/permissions';
import { useAuth } from '@mobile/providers/auth-provider';
import {
  useOfficePickupHandover,
  useOfficePickupList,
  usePickupContext,
  useWhatsAppAvailability,
} from '../../hooks';
import { OfficePickupContent } from './office-pickup-content';

/**
 * Mobile counterpart of the web "Waiting for Pickup" page: hand a sender-paid
 * parcel to its receiver after the collection OTP is verified.
 */
export function OfficePickupScreen() {
  const { session } = useAuth();
  const [batchOpen, setBatchOpen] = useState(false);
  const allowed = canCompleteOfficePickup(session.user?.permissions ?? []);
  const context = usePickupContext();
  const list = useOfficePickupList(context, allowed);
  const isWhatsAppAvailable = useWhatsAppAvailability();
  const reloadList = list.reload;
  const onFinished = useCallback(() => void reloadList(), [reloadList]);
  const handover = useOfficePickupHandover({
    context,
    isPickupOtpRequired: list.isPickupOtpRequired,
    isPickupQueueEnabled: list.isPickupQueueEnabled,
    isWhatsAppAvailable,
    onFinished,
  });

  if (!allowed) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to complete office pickups."
        />
      </Screen>
    );
  }

  if (batchOpen && context.branchId) {
    return (
      <Screen keyboardShouldPersistTaps="handled">
        <MobileParcelBatchHandover
          key={context.branchId}
          workflow="office-pickup"
          onClose={() => setBatchOpen(false)}
          onConfirmed={onFinished}
          whatsappAvailable={isWhatsAppAvailable}
        />
      </Screen>
    );
  }

  const subtitle = list.isPickupQueueEnabled
    ? 'Sender-paid parcels awaiting office pickup and identity verification.'
    : 'Search for a sender-paid parcel to process pickup at this branch.';

  return (
    <Screen
      keyboardShouldPersistTaps="handled"
      refreshing={list.loading}
      onRefresh={handover.parcel ? undefined : () => void list.refresh()}
    >
      <PageHeader title="Waiting for Pickup" subtitle={subtitle} />
      <OfficePickupContent
        context={context}
        list={list}
        handover={handover}
        isWhatsAppAvailable={isWhatsAppAvailable}
        onOpenBatch={() => setBatchOpen(true)}
      />
    </Screen>
  );
}
