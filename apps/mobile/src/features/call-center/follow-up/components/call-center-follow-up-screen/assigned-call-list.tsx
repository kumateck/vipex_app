import { ParcelInstructions } from '@mobile/components/courier';
import { AppText, Button, Card, SkeletonCard, TextField } from '@mobile/components/ui/v2';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { StyleSheet, Text, View } from 'react-native';
import { getParcelStatusLabel } from '@mobile/constants/parcel-status';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { formatPsw, formatReceivedAt } from '../../utils';
import { ParcelStatus } from '@mobile/constants/parcel-status';

type Props = {
  search: string;
  loading: boolean;
  saving: boolean;
  parcels: ParcelSearchRow[];
  onSearchChange: (value: string) => void;
  onSearch: () => void;
  onOpenOutcome: (parcel: ParcelSearchRow) => void;
  onMarkCalled: (parcel: ParcelSearchRow) => void;
  onCallPhone: (phone: string | null | undefined) => void;
};

export function AssignedCallList(props: Props) {
  return (
    <>
      <View style={styles.searchRow}>
        <View style={styles.searchInput}>
          <TextField
            value={props.search}
            onChangeText={props.onSearchChange}
            placeholder="Booking, tracking, receiver or phone"
            returnKeyType="search"
            onSubmitEditing={props.onSearch}
          />
        </View>
        <Button title="Search" loading={props.loading} onPress={props.onSearch} />
      </View>
      {props.loading ? (
        <>
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </>
      ) : props.parcels.length ? (
        props.parcels.map((parcel) => (
          <Card key={parcel.id}>
            <View style={styles.topRow}>
              <View style={styles.identity}>
                <AppText variant="headline" style={styles.title}>
                  {parcel.bookingCode}
                </AppText>
                <AppText variant="caption1" tone="subtle" style={styles.caption}>
                  Received {formatReceivedAt(parcel.receivedAt)}
                </AppText>
              </View>
              <ContactState contacted={Boolean(parcel.callCenterCalledAt)} />
            </View>
            <ParcelInstructions
              callSender={parcel.callSender}
              homeDeliveryRequested={parcel.homeDeliveryRequested}
            />
            <ParcelHandoverNoteAction
              parcelId={parcel.id}
              hasHandoverNote={parcel.hasHandoverNote}
              handoverNoteCritical={parcel.handoverNoteCritical}
            />
            <View style={styles.details}>
              <AppText variant="subhead" style={styles.text}>
                {parcel.receiverName ?? '-'}
              </AppText>
              <AppText variant="subhead" tone="muted" style={styles.text}>
                {[parcel.receiverPhone, parcel.receiverPhone2].filter(Boolean).join(', ') || '-'}
              </AppText>
              <AppText variant="subhead" tone="muted" style={styles.text}>
                {parcel.parcelDetails || '-'} · {parcel.parcelContent || '-'}
              </AppText>
              <AppText variant="caption1" tone="subtle" style={styles.caption}>
                {parcel.sourceLocationName ?? parcel.sourceName ?? '-'} →{' '}
                {pickupOfficeLabel(parcel.pickupLocationName, parcel.receivingOfficeName) ||
                  parcel.destinationName ||
                  '-'}
              </AppText>
            </View>
            <View style={styles.metaRow}>
              <AppText variant="caption1" tone="subtle" style={styles.caption}>
                {getParcelStatusLabel(parcel.status)}
              </AppText>
              <AppText variant="footnote" style={styles.payment}>
                Receiver pays: {formatPsw(parcel.plannedToBePaidPsw)}
              </AppText>
            </View>
            <View style={styles.callRow}>
              <View style={styles.callAction}>
                <Button
                  title="Call receiver"
                  variant="secondary"
                  disabled={!parcel.receiverPhone || props.saving}
                  onPress={() => props.onCallPhone(parcel.receiverPhone)}
                />
              </View>
              <View style={styles.callAction}>
                <Button
                  title="Call sender"
                  variant="secondary"
                  disabled={!parcel.senderPhone || props.saving}
                  onPress={() => props.onCallPhone(parcel.senderPhone)}
                />
              </View>
            </View>
            {(
              [
                ParcelStatus.ARRIVED_AT_DESTINATION,
                ParcelStatus.CUSTOMER_CONTACTED,
                ParcelStatus.RETURNED_TO_OFFICE,
                ParcelStatus.AWAITING_PICKUP,
                ParcelStatus.HOME_DELIVERY_REQUESTED,
              ] as number[]
            ).includes(parcel.status) ? (
              <Button
                title="Change outcome and record call"
                disabled={props.saving}
                onPress={() => props.onOpenOutcome(parcel)}
              />
            ) : null}
            <Button
              title="Mark as called"
              variant="secondary"
              disabled={props.saving}
              onPress={() => props.onMarkCalled(parcel)}
            />
          </Card>
        ))
      ) : (
        <AppText variant="subhead" tone="subtle" style={styles.empty}>
          No parcels are currently assigned to you for calling.
        </AppText>
      )}
    </>
  );
}

function ContactState({ contacted }: { contacted: boolean }) {
  const { theme } = useAppearance();
  const tone = contacted ? theme.colors.success : theme.colors.warning;
  return (
    <View style={[styles.contactChip, { backgroundColor: `${tone}1F` }]}>
      <Text style={[styles.contactText, { color: tone }]}>
        {contacted ? 'Contacted' : 'Not Contacted'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  searchInput: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  identity: { flex: 1 },
  title: { ...mobileTextStyles.headline },
  caption: { ...mobileTextStyles.caption1 },
  text: { ...mobileTextStyles.subhead },
  details: { gap: 2 },
  metaRow: { gap: mobileSpacing.xs },
  callRow: { flexDirection: 'row', gap: mobileSpacing.sm },
  callAction: { flex: 1 },
  payment: { ...mobileTextStyles.footnote, fontWeight: '700' },
  contactChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  contactText: { ...mobileTextStyles.caption1, fontWeight: '700' },
  empty: { ...mobileTextStyles.subhead, textAlign: 'center', paddingVertical: mobileSpacing.xxl },
});
