import { ParcelInstructions } from './parcel-instructions';
import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
import type { ReactNode } from 'react';
import { getParcelStatusLabel, ParcelStatus } from '@mobile/constants/parcel-status';
import { AppText, Button, Card, StatusBadge } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';

type ParcelCardData = ParcelHandoverNoteIndicator & {
  id?: string;
  bookingCode: string;
  parcelDetails: string;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
  pickupQueueCode?: string | null;
  senderName?: string | null;
  senderPhone?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  status: string | number;
  isDeleted?: boolean;
  pickupLocationName?: string | null;
  receivingOfficeName?: string | null;
};

type ParcelCardProps = {
  parcel: ParcelCardData;
  children?: ReactNode;
  onPress?: () => void;
  actionLabel?: string;
};

export function ParcelCard({
  parcel,
  onPress,
  actionLabel = 'Open Parcel',
  children,
}: ParcelCardProps) {
  const { theme } = useAppearance();
  const routeText =
    [parcel.senderName ?? '-', parcel.receiverName ?? '-'].filter(Boolean).join(' → ') || '-';
  const isVoidStatus =
    (typeof parcel.status === 'number' && parcel.status === ParcelStatus.CANCELLED) ||
    (typeof parcel.status === 'string' && parcel.status.toLowerCase().includes('cancel'));

  return (
    <Card>
      <AppText variant="title3" weight="700">
        {parcel.bookingCode}
      </AppText>
      <AppText variant="subhead" weight="600" tone="muted">
        {routeText}
      </AppText>
      <AppText variant="subhead" tone="muted">
        Sender: {parcel.senderName ?? '-'} ({parcel.senderPhone ?? '-'})
      </AppText>
      <AppText variant="subhead" tone="muted">
        Receiver: {parcel.receiverName ?? '-'} ({parcel.receiverPhone ?? '-'})
      </AppText>
      <AppText variant="subhead" tone="subtle">
        {parcel.parcelDetails}
      </AppText>
      <PickupOfficeText
        location={parcel.pickupLocationName}
        office={parcel.receivingOfficeName}
        style={[mobileTextStyles.subhead, { color: theme.colors.textMuted, fontWeight: '600' }]}
      />
      <StatusBadge
        label={
          typeof parcel.status === 'number' ? getParcelStatusLabel(parcel.status) : parcel.status
        }
      />
      <ParcelInstructions
        callSender={parcel.callSender}
        homeDeliveryRequested={parcel.homeDeliveryRequested}
      />
      {parcel.pickupQueueCode ? (
        <AppText variant="title3" weight="700">
          Queue {parcel.pickupQueueCode}
        </AppText>
      ) : null}
      {parcel.id ? (
        <ParcelHandoverNoteAction
          parcelId={parcel.id}
          hasHandoverNote={parcel.hasHandoverNote}
          handoverNoteCritical={parcel.handoverNoteCritical}
        />
      ) : null}
      {isVoidStatus ? (
        <AppText variant="subhead" weight="700" tone="danger">
          Void Record
        </AppText>
      ) : null}
      {parcel.isDeleted ? (
        <AppText variant="subhead" weight="700" tone="danger">
          Deleted Record
        </AppText>
      ) : null}
      {onPress ? <Button title={actionLabel} onPress={onPress} variant="secondary" /> : null}
      {children}
    </Card>
  );
}
