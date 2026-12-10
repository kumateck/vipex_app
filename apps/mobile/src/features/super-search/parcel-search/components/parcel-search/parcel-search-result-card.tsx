import { ParcelInstructions } from '@mobile/components/courier';
import { AppText, StatusBadge } from '@mobile/components/ui/v2';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ParcelStatus, getParcelRiderLine } from '@mobile/constants/parcel-status';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileShadow, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { StorageFeeBadge } from './storage-fee-badge';

export function ParcelSearchResultCard({
  parcel,
  onPress,
}: {
  parcel: ParcelSearchRow;
  onPress: () => void;
}) {
  const { theme } = useAppearance();
  const cancelled = parcel.status === ParcelStatus.CANCELLED;
  const route = `${parcel.sourceName ?? 'Source'} → ${parcel.destinationName ?? 'Destination'}`;
  const pickup = pickupOfficeLabel(parcel.pickupLocationName, parcel.receivingOfficeName);
  const rider = getParcelRiderLine(parcel.status, parcel.riderName);

  return (
    <View style={[styles.card, mobileShadow.card, { backgroundColor: theme.colors.card }]}>
      <View style={styles.topRow}>
        <View style={styles.bookingWrap}>
          <AppText variant="caption2" tone="subtle" style={styles.eyebrow}>
            BOOKING
          </AppText>
          <Text numberOfLines={1} style={[styles.booking, { color: theme.colors.text }]}>
            {parcel.bookingCode}
          </Text>
          <ParcelHandoverNoteAction
            parcelId={parcel.id}
            hasHandoverNote={parcel.hasHandoverNote}
            handoverNoteCritical={parcel.handoverNoteCritical}
          />
        </View>
        <View style={styles.statusWrap}>
          <StatusBadge label={String(parcel.status)} />
          {rider ? (
            <Text numberOfLines={2} style={[styles.rider, { color: theme.colors.textMuted }]}>
              {rider.label}: {rider.name}
            </Text>
          ) : null}
          <Text numberOfLines={2} style={[styles.rider, { color: theme.colors.textMuted }]}>
            Created By: {parcel.createdByName ?? '-'}
          </Text>
        </View>
      </View>

      <ParcelInstructions
        callSender={parcel.callSender}
        homeDeliveryRequested={parcel.homeDeliveryRequested}
      />

      <View style={[styles.route, { backgroundColor: theme.colors.cardMuted }]}>
        <Ionicons name="navigate-outline" size={16} color={theme.colors.secondary} />
        <Text numberOfLines={2} style={[styles.routeText, { color: theme.colors.text }]}>
          {route}
        </Text>
      </View>

      {pickup ? (
        <AppText variant="subhead" style={styles.routeText}>
          Pickup: {pickup}
        </AppText>
      ) : null}

      <View style={styles.personRow}>
        <Ionicons name="arrow-up-circle-outline" size={18} color={theme.colors.primary} />
        <View style={styles.personCopy}>
          <AppText variant="caption2" tone="subtle" style={styles.personLabel}>
            Sender
          </AppText>
          <Text numberOfLines={1} style={[styles.personName, { color: theme.colors.text }]}>
            {parcel.senderName ?? '—'}
          </Text>
        </View>
        <AppText variant="caption1" tone="muted" style={styles.phone}>
          {[parcel.senderPhone, parcel.senderPhone2].filter(Boolean).join(' / ') || '—'}
        </AppText>
      </View>
      <View style={styles.personRow}>
        <Ionicons name="arrow-down-circle-outline" size={18} color={theme.colors.secondary} />
        <View style={styles.personCopy}>
          <AppText variant="caption2" tone="subtle" style={styles.personLabel}>
            Receiver
          </AppText>
          <Text numberOfLines={1} style={[styles.personName, { color: theme.colors.text }]}>
            {parcel.receiverName ?? '—'}
          </Text>
        </View>
        <AppText variant="caption1" tone="muted" style={styles.phone}>
          {[parcel.receiverPhone, parcel.receiverPhone2].filter(Boolean).join(' / ') || '—'}
        </AppText>
      </View>

      <View style={{ gap: 4 }}>
        <Text selectable style={[styles.meta, { color: theme.colors.textMuted }]}>
          Tracking {parcel.trackingCode}
        </Text>
        {parcel.returnTag ? (
          <Text selectable style={[styles.meta, { color: theme.colors.textMuted }]}>
            Return tag {parcel.returnTag}
          </Text>
        ) : null}
        {parcel.consignmentCode ? (
          <AppText variant="caption1" tone="muted" style={styles.meta}>
            Consignment {parcel.consignmentCode}
          </AppText>
        ) : null}
        {parcel.currentHolderWarehouseName ||
        parcel.currentHolderLocationName ||
        parcel.currentHolderBranchName ? (
          <AppText variant="caption1" tone="muted" style={styles.meta}>
            Current holder{' '}
            {parcel.currentHolderWarehouseName ??
              parcel.currentHolderLocationName ??
              parcel.currentHolderBranchName}
          </AppText>
        ) : null}
        {typeof parcel.outstandingPrincipalPsw === 'number' &&
        parcel.outstandingPrincipalPsw > 0 ? (
          <AppText variant="caption1" tone="muted" style={styles.meta}>
            Outstanding principal GHS {(parcel.outstandingPrincipalPsw / 100).toFixed(2)}
          </AppText>
        ) : null}
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="cube-outline" size={16} color={theme.colors.textSubtle} />
        <AppText variant="caption1" tone="muted" style={styles.meta}>
          {parcel.parcelDetails || 'No parcel description'}
        </AppText>
        {cancelled || parcel.isDeleted ? (
          <AppText variant="caption1" tone="danger" style={styles.alert}>
            {parcel.isDeleted ? 'Deleted' : 'Void'}
          </AppText>
        ) : null}
        <StorageFeeBadge storageChargePsw={parcel.storageChargePsw} />
      </View>

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`View details for ${parcel.bookingCode}`}
        style={({ pressed }) => [
          styles.action,
          { backgroundColor: `${theme.colors.secondary}16`, opacity: pressed ? 0.72 : 1 },
        ]}
      >
        <Text style={[styles.actionText, { color: theme.colors.secondary }]}>View details</Text>
        <View style={[styles.actionIcon, { backgroundColor: theme.colors.secondary }]}>
          <Ionicons name="arrow-forward" size={16} color={theme.colors.secondaryText} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: mobileRadius.xl, padding: mobileSpacing.lg, gap: mobileSpacing.md },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  bookingWrap: { flex: 1, minWidth: 0 },
  statusWrap: { alignItems: 'flex-end', gap: 4, maxWidth: '50%' },
  rider: { ...mobileTextStyles.caption1, fontWeight: '600', textAlign: 'right' },
  eyebrow: { ...mobileTextStyles.caption2, fontWeight: '700', letterSpacing: 0.5 },
  booking: { ...mobileTextStyles.title2 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 13, padding: 11 },
  routeText: { ...mobileTextStyles.subhead, fontWeight: '600', flex: 1 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  personCopy: { flex: 1, minWidth: 0 },
  personLabel: { ...mobileTextStyles.caption2 },
  personName: { ...mobileTextStyles.subhead, fontWeight: '600' },
  phone: { ...mobileTextStyles.caption1, maxWidth: '35%' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  meta: { ...mobileTextStyles.caption1, flex: 1 },
  alert: { ...mobileTextStyles.caption1, fontWeight: '700' },
  action: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: mobileRadius.lg,
    paddingLeft: mobileSpacing.lg,
    paddingRight: mobileSpacing.sm,
  },
  actionText: { ...mobileTextStyles.headline },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
