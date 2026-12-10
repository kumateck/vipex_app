import { ParcelInstructions } from './parcel-instructions';
import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { PickupQueueCard } from '@mobile/types/parcels';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

type QueueCardProps = {
  card: PickupQueueCard;
  children?: ReactNode;
  onCopy?: () => void;
  onShare?: () => void;
};

export function QueueCard({ card, onCopy, onShare, children }: QueueCardProps) {
  const { theme } = useAppearance();
  return (
    <Card>
      <AppText variant="eyebrow" tone="muted">
        Queue Code
      </AppText>
      <AppText style={[styles.code, { color: theme.colors.secondary }]}>{card.queueCode}</AppText>
      <AppText variant="subhead" tone="muted">
        Number: {card.queueNumber}
      </AppText>
      <AppText variant="subhead" tone="muted">
        Booking: {card.bookingCode}
      </AppText>
      <ParcelInstructions
        callSender={card.callSender}
        homeDeliveryRequested={card.homeDeliveryRequested}
      />
      <PickupOfficeText
        location={card.pickupLocationName}
        office={card.receivingOfficeName}
        style={[mobileTextStyles.subhead, { color: theme.colors.textMuted }]}
      />
      <ParcelHandoverNoteAction
        parcelId={card.parcelId}
        hasHandoverNote={card.hasHandoverNote}
        handoverNoteCritical={card.handoverNoteCritical}
      />
      <AppText variant="subhead" tone="muted">
        Receiver: {card.receiverName ?? '-'} ({card.receiverPhone ?? '-'})
      </AppText>
      {onCopy || onShare ? (
        <View style={styles.row}>
          {onCopy ? (
            <Button title="Copy" icon="copy-outline" onPress={onCopy} variant="secondary" />
          ) : null}
          {onShare ? (
            <Button title="Share" icon="share-outline" onPress={onShare} variant="secondary" />
          ) : null}
        </View>
      ) : null}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  code: { fontSize: 36, lineHeight: 40, fontWeight: '800' },
  row: { flexDirection: 'row', gap: mobileSpacing.sm, flexWrap: 'wrap' },
});
