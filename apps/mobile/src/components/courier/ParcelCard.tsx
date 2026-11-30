import { ParcelInstructions } from './parcel-instructions';
import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { ParcelStatus } from '@mobile/constants/parcel-status';
import { AppButton, AppCard, AppStatusChip } from '@mobile/components/ui';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTypography } from '@mobile/theme/layout';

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
    <AppCard>
      <Text style={[styles.bookingCode, { color: theme.colors.text }]}>{parcel.bookingCode}</Text>
      <Text style={[styles.route, { color: theme.colors.textMuted }]}>{routeText}</Text>
      <Text style={[styles.body, { color: theme.colors.textMuted }]}>
        Sender: {parcel.senderName ?? '-'} ({parcel.senderPhone ?? '-'})
      </Text>
      <Text style={[styles.body, { color: theme.colors.textMuted }]}>
        Receiver: {parcel.receiverName ?? '-'} ({parcel.receiverPhone ?? '-'})
      </Text>
      <Text style={[styles.body, { color: theme.colors.textSubtle }]}>{parcel.parcelDetails}</Text>
      <PickupOfficeText
        location={parcel.pickupLocationName}
        office={parcel.receivingOfficeName}
        style={[styles.route, { color: theme.colors.textMuted }]}
      />
      <AppStatusChip label={parcel.status} />
      <ParcelInstructions
        callSender={parcel.callSender}
        homeDeliveryRequested={parcel.homeDeliveryRequested}
      />
      {parcel.pickupQueueCode ? (
        <Text style={[styles.bookingCode, { color: theme.colors.text }]}>
          Queue {parcel.pickupQueueCode}
        </Text>
      ) : null}
      {parcel.id ? (
        <ParcelHandoverNoteAction
          parcelId={parcel.id}
          hasHandoverNote={parcel.hasHandoverNote}
          handoverNoteCritical={parcel.handoverNoteCritical}
        />
      ) : null}
      {isVoidStatus ? (
        <Text style={[styles.void, { color: theme.colors.danger }]}>Void Record</Text>
      ) : null}
      {parcel.isDeleted ? (
        <Text style={[styles.deleted, { color: theme.colors.danger }]}>Deleted Record</Text>
      ) : null}
      {onPress ? <AppButton title={actionLabel} onPress={onPress} variant="secondary" /> : null}
      {children}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  bookingCode: { fontSize: mobileTypography.sectionTitle, fontWeight: '800' },
  route: { fontSize: mobileTypography.body, fontWeight: '600' },
  body: { fontSize: mobileTypography.body, lineHeight: 19 },
  void: { fontWeight: '700' },
  deleted: { fontWeight: '700' },
});
