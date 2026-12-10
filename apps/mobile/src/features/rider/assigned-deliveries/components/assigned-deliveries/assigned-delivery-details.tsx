import { memo, type ComponentProps } from 'react';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { formatCedisFromPsw } from '@mobile/features/rider/hooks/use-rider-board-data';
import type { RiderDoorstepRecord } from '@mobile/types/parcels';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ActiveDeliveryAction } from '../../types';
import { getOutstandingDeliveryFeePsw, getOutstandingPrincipalPsw } from '../../utils';

function InfoRow(props: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  const { theme } = useAppearance();
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: theme.colors.cardMuted }]}>
        <Ionicons name={props.icon} size={17} color={theme.colors.textMuted} />
      </View>
      <View style={styles.infoCopy}>
        <AppText variant="caption1" tone="subtle" style={styles.infoLabel}>
          {props.label}
        </AppText>
        <AppText variant="subhead" style={styles.infoValue}>
          {props.value}
        </AppText>
      </View>
    </View>
  );
}

type Props = {
  delivery: RiderDoorstepRecord;
  canComplete: boolean;
  hasPendingChange: boolean;
  activeAction: ActiveDeliveryAction;
  onConfirm: (parcelId: string) => void;
  onRequestChange: (delivery: RiderDoorstepRecord) => void;
  onReturn: (parcelId: string) => void;
};

export const AssignedDeliveryDetails = memo(function AssignedDeliveryDetails(props: Props) {
  const { theme } = useAppearance();
  const isBusy = props.activeAction?.parcelId === props.delivery.parcelId;
  return (
    <Card>
      <View style={styles.heading}>
        <View>
          <AppText variant="headline" style={styles.title}>
            Delivery details
          </AppText>
          <AppText variant="caption1" tone="subtle" style={styles.subtitle}>
            Confirm before handover
          </AppText>
        </View>
        <Ionicons name="receipt-outline" size={22} color={theme.colors.primary} />
      </View>

      <View style={styles.infoList}>
        <InfoRow icon="cube-outline" label="Parcel" value={props.delivery.parcelDetails || '-'} />
        <InfoRow
          icon="call-outline"
          label="Receiver phone"
          value={props.delivery.receiverPhone ?? '-'}
        />
        <InfoRow
          icon="location-outline"
          label="Drop-off address"
          value={props.delivery.dropoffAddress ?? '-'}
        />
        {props.delivery.secondReceiverId ? (
          <InfoRow
            icon="person-add-outline"
            label="Second receiver"
            value={
              [props.delivery.secondReceiverName, props.delivery.secondReceiverPhone]
                .filter(Boolean)
                .join(' · ') || '-'
            }
          />
        ) : null}
      </View>

      <View style={[styles.breakdown, { backgroundColor: theme.colors.cardMuted }]}>
        <View style={styles.moneyRow}>
          <AppText variant="subhead" tone="muted" style={styles.moneyLabel}>
            To-be-paid
          </AppText>
          <AppText variant="subhead" style={styles.moneyValue}>
            {formatCedisFromPsw(getOutstandingPrincipalPsw(props.delivery))}
          </AppText>
        </View>
        <View style={styles.moneyRow}>
          <AppText variant="subhead" tone="muted" style={styles.moneyLabel}>
            Delivery fee
          </AppText>
          <AppText variant="subhead" style={styles.moneyValue}>
            {formatCedisFromPsw(getOutstandingDeliveryFeePsw(props.delivery))}
          </AppText>
        </View>
      </View>

      {props.canComplete ? (
        <View style={styles.actions}>
          {props.hasPendingChange ? (
            <View style={[styles.pendingNote, { backgroundColor: `${theme.colors.primary}12` }]}>
              <Ionicons name="time-outline" size={18} color={theme.colors.primary} />
              <AppText variant="caption1" tone="muted" style={styles.pendingText}>
                Address and fee change awaiting review. Delivery confirmation is locked.
              </AppText>
            </View>
          ) : null}
          <Button
            title="Confirm delivery"
            loading={isBusy && props.activeAction?.type === 'delivered'}
            disabled={isBusy || props.hasPendingChange}
            onPress={() => props.onConfirm(props.delivery.parcelId)}
          />
          <Button
            title="Request address/fee change"
            variant="secondary"
            disabled={isBusy || props.hasPendingChange}
            onPress={() => props.onRequestChange(props.delivery)}
          />
          <Button
            title="Return to office"
            variant="secondary"
            loading={isBusy && props.activeAction?.type === 'returned'}
            disabled={isBusy}
            onPress={() => props.onReturn(props.delivery.parcelId)}
          />
        </View>
      ) : (
        <AppText variant="footnote" tone="subtle" style={styles.permissionNote}>
          You can view this delivery, but your role cannot complete or return it.
        </AppText>
      )}
    </Card>
  );
});

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...mobileTextStyles.headline },
  subtitle: { ...mobileTextStyles.caption1, marginTop: 2 },
  infoList: { gap: mobileSpacing.md, marginTop: mobileSpacing.xs },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: mobileRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCopy: { flex: 1, minWidth: 0 },
  infoLabel: { ...mobileTextStyles.caption1 },
  infoValue: { ...mobileTextStyles.subhead, fontWeight: '600', marginTop: 1 },
  breakdown: { borderRadius: mobileRadius.md, padding: mobileSpacing.md, gap: mobileSpacing.sm },
  moneyRow: { flexDirection: 'row', justifyContent: 'space-between', gap: mobileSpacing.sm },
  moneyLabel: { ...mobileTextStyles.subhead },
  moneyValue: { ...mobileTextStyles.subhead, fontWeight: '700' },
  actions: { gap: mobileSpacing.sm },
  pendingNote: {
    flexDirection: 'row',
    gap: mobileSpacing.xs,
    borderRadius: mobileRadius.md,
    padding: mobileSpacing.sm,
  },
  pendingText: { ...mobileTextStyles.caption1, flex: 1 },
  permissionNote: { ...mobileTextStyles.footnote, textAlign: 'center' },
});
