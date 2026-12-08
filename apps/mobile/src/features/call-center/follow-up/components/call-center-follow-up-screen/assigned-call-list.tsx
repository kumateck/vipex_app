import { ParcelInstructions } from '@mobile/components/courier';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton, AppCard, AppInput, AppSkeletonCard } from '@mobile/components/ui';
import { getParcelStatusLabel } from '@mobile/constants/parcel-status';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { formatPsw, formatReceivedAt } from '../../utils';
import { CALL_RESULT_LABELS, canSendCallArrivalSms } from '@/shared/shipments/call-center-attempt';

type Props = {
  search: string;
  loading: boolean;
  saving: boolean;
  parcels: ParcelSearchRow[];
  onSearchChange: (value: string) => void;
  onSearch: () => void;
  selectedIds: ReadonlySet<string>;
  onToggleSelection: (id: string) => void;
  onOpenBulk: () => void;
  onOpenOutcome: (parcel: ParcelSearchRow) => void;
  includeSavedOutcomes: boolean;
  onIncludeSavedOutcomesChange: (value: boolean) => void;
  onResendArrival: (parcel: ParcelSearchRow) => void;
  onCallPhone: (phone: string | null | undefined) => void;
};

export function AssignedCallList(props: Props) {
  const { theme } = useAppearance();
  const selectedCount = props.parcels.filter(
    (parcel) => props.selectedIds.has(parcel.id) && !parcel.callCenterCalledAt,
  ).length;
  return (
    <>
      <View style={styles.searchRow}>
        <View style={styles.searchInput}>
          <AppInput
            value={props.search}
            onChangeText={props.onSearchChange}
            placeholder="Booking, tracking, receiver or phone"
            returnKeyType="search"
            onSubmitEditing={props.onSearch}
          />
        </View>
        <AppButton title="Search" loading={props.loading} onPress={props.onSearch} />
      </View>
      <View style={styles.filterRow}>
        <Text style={[styles.text, { color: theme.colors.text }]}>Include saved outcomes</Text>
        <Switch
          accessibilityLabel="Include saved outcomes"
          value={props.includeSavedOutcomes}
          onValueChange={props.onIncludeSavedOutcomesChange}
          disabled={props.saving}
        />
      </View>
      {selectedCount ? (
        <AppButton
          title={`Bulk call outcome (${selectedCount})`}
          onPress={props.onOpenBulk}
          disabled={props.saving || props.loading}
        />
      ) : null}
      {props.loading ? (
        <>
          <AppSkeletonCard lines={5} />
          <AppSkeletonCard lines={5} />
        </>
      ) : props.parcels.length ? (
        props.parcels.map((parcel) => (
          <AppCard key={parcel.id}>
            <View style={styles.topRow}>
              <View style={styles.identity}>
                <Text style={[styles.title, { color: theme.colors.text }]}>
                  {parcel.bookingCode}
                </Text>
                <Text style={[styles.caption, { color: theme.colors.textSubtle }]}>
                  Received {formatReceivedAt(parcel.receivedAt)}
                </Text>
              </View>
              <ContactState parcel={parcel} />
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
              <Text style={[styles.text, { color: theme.colors.text }]}>
                {parcel.receiverName ?? '-'}
              </Text>
              <Text style={[styles.text, { color: theme.colors.textMuted }]}>
                {[parcel.receiverPhone, parcel.receiverPhone2].filter(Boolean).join(', ') || '-'}
              </Text>
              <Text style={[styles.text, { color: theme.colors.textMuted }]}>
                {parcel.parcelDetails || '-'} · {parcel.parcelContent || '-'}
              </Text>
              <Text style={[styles.caption, { color: theme.colors.textSubtle }]}>
                {parcel.sourceLocationName ?? parcel.sourceName ?? '-'} →{' '}
                {pickupOfficeLabel(parcel.pickupLocationName, parcel.receivingOfficeName) ||
                  parcel.destinationName ||
                  '-'}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={[styles.caption, { color: theme.colors.textSubtle }]}>
                {getParcelStatusLabel(parcel.status)}
              </Text>
              <Text style={[styles.payment, { color: theme.colors.text }]}>
                Receiver pays: {formatPsw(parcel.plannedToBePaidPsw)}
              </Text>
            </View>
            {parcel.callCenterAttempt?.note ? (
              <Text style={[styles.text, { color: theme.colors.text }]}>
                {parcel.callCenterAttempt.note}
              </Text>
            ) : null}
            {parcel.callCenterAttempt && !parcel.callCenterCalledAt ? (
              <Text style={[styles.caption, { color: theme.colors.textMuted }]}>
                Follow-up needed
              </Text>
            ) : null}
            <View style={styles.callRow}>
              <View style={styles.callAction}>
                <AppButton
                  title="Call receiver"
                  variant="secondary"
                  disabled={!parcel.receiverPhone || props.saving}
                  onPress={() => props.onCallPhone(parcel.receiverPhone)}
                />
              </View>
              <View style={styles.callAction}>
                <AppButton
                  title="Call sender"
                  variant="secondary"
                  disabled={!parcel.senderPhone || props.saving}
                  onPress={() => props.onCallPhone(parcel.senderPhone)}
                />
              </View>
            </View>
            {!parcel.callCenterCalledAt ? (
              <AppButton
                title="Called"
                disabled={props.saving}
                onPress={() => props.onOpenOutcome(parcel)}
              />
            ) : null}
            {!parcel.callCenterCalledAt ? (
              <AppButton
                title={
                  props.selectedIds.has(parcel.id)
                    ? 'Selected for bulk call'
                    : 'Select for bulk call'
                }
                variant={props.selectedIds.has(parcel.id) ? 'tinted' : 'plain'}
                disabled={props.saving}
                onPress={() => props.onToggleSelection(parcel.id)}
              />
            ) : null}
            {canSendCallArrivalSms(parcel) ? (
              <AppButton
                title="Send arrival SMS"
                variant="secondary"
                disabled={props.saving}
                onPress={() => props.onResendArrival(parcel)}
              />
            ) : null}
          </AppCard>
        ))
      ) : (
        <Text style={[styles.empty, { color: theme.colors.textSubtle }]}>
          No parcels are currently assigned to you for calling.
        </Text>
      )}
    </>
  );
}

function ContactState({ parcel }: { parcel: ParcelSearchRow }) {
  const { theme } = useAppearance();
  const result = parcel.callCenterAttempt?.result;
  const contacted = result ? result === 'picked' : Boolean(parcel.callCenterCalledAt);
  const tone = contacted ? theme.colors.success : theme.colors.warning;
  return (
    <View style={[styles.contactChip, { backgroundColor: `${tone}1F` }]}>
      <Text style={[styles.contactText, { color: tone }]}>
        {result ? CALL_RESULT_LABELS[result] : contacted ? 'Called' : 'Not called'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  searchInput: { flex: 1 },
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
