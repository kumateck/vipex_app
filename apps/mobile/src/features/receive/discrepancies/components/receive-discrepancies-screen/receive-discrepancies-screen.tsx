import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  SelectField,
  SkeletonCard,
  TextField,
} from '@mobile/components/ui/v2';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { canViewIncomingConsignments } from '@mobile/lib/permissions';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { useReceiveDiscrepancies } from '../../hooks';
import type { DiscrepancyPhoto, DiscrepancyType } from '../../types';
import { DiscrepancyPhotoCapture } from '../discrepancy-photo-capture';

const TYPE_OPTIONS = [
  { value: 'record_not_physical', label: 'System record, parcel missing' },
  { value: 'physical_missing_in_system', label: 'Physical parcel, no system record' },
];

export function ReceiveDiscrepanciesScreen() {
  const { session } = useAuth();
  const { theme } = useAppearance();
  const canRead = canViewIncomingConsignments(session.user?.permissions ?? []);
  const workflow = useReceiveDiscrepancies(canRead);
  const [creating, setCreating] = useState(false);
  const [type, setType] = useState<DiscrepancyType>('record_not_physical');
  const [search, setSearch] = useState('');
  const [parcel, setParcel] = useState<ParcelSearchRow | null>(null);
  const [trackingCode, setTrackingCode] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<DiscrepancyPhoto | null>(null);
  const validIdentity =
    type === 'record_not_physical'
      ? Boolean(parcel)
      : Boolean(trackingCode.trim() || bookingCode.trim());
  const valid = validIdentity && notes.trim().length > 0 && Boolean(photo);

  if (!canRead)
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to record receiving discrepancies."
        />
      </Screen>
    );

  const reset = () => {
    setCreating(false);
    setParcel(null);
    setSearch('');
    setTrackingCode('');
    setBookingCode('');
    setNotes('');
    setPhoto(null);
  };

  const submit = async () => {
    if (!photo) return;
    if (
      await workflow.submit({
        discrepancyType: type,
        parcel,
        trackingCode,
        bookingCode,
        notes,
        photo,
      })
    )
      reset();
  };

  return (
    <Screen>
      <PageHeader
        title="Receiving Discrepancies"
        subtitle="Record missing or unmatched parcels with mandatory photo evidence."
        actions={
          <Button
            title={creating ? 'Cancel' : 'Log new'}
            variant="ghost"
            onPress={() => (creating ? reset() : setCreating(true))}
          />
        }
      />
      {workflow.pendingEvidence ? (
        <Card>
          <AppText variant="headline" tone="warning" style={styles.title}>
            Photo evidence pending
          </AppText>
          <AppText variant="subhead" tone="muted" style={styles.text}>
            The discrepancy was saved. Retry the photo upload without logging another discrepancy.
          </AppText>
          <Button
            title="Retry photo upload"
            loading={workflow.saving}
            onPress={() => void workflow.retryEvidence()}
          />
        </Card>
      ) : null}
      {creating ? (
        <>
          <Card>
            <SelectField
              label="Discrepancy type"
              value={type}
              options={TYPE_OPTIONS}
              onChange={(value) => {
                setType(value as DiscrepancyType);
                setParcel(null);
              }}
            />
            {type === 'record_not_physical' ? (
              <>
                <AppText variant="footnote" weight="600" tone="muted">
                  Find expected parcel
                </AppText>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <TextField
                      value={search}
                      onChangeText={setSearch}
                      placeholder="Tracking or booking code"
                    />
                  </View>
                  <Button
                    title="Find"
                    variant="secondary"
                    onPress={() => void workflow.searchParcels(search)}
                  />
                </View>
                {workflow.matches.map((match) => (
                  <Pressable
                    key={match.id}
                    onPress={() => setParcel(match)}
                    style={[
                      styles.match,
                      {
                        borderColor:
                          parcel?.id === match.id ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                  >
                    <AppText variant="headline" style={styles.title}>
                      {match.bookingCode}
                      {match.receivingOfficeName
                        ? ` · ${pickupOfficeLabel(match.pickupLocationName, match.receivingOfficeName)}`
                        : ''}
                    </AppText>
                    <AppText variant="subhead" tone="muted" style={styles.text}>
                      {match.trackingCode} · {match.parcelDetails}
                    </AppText>
                  </Pressable>
                ))}
              </>
            ) : (
              <>
                <TextField
                  label="Tracking code (if visible)"
                  value={trackingCode}
                  onChangeText={setTrackingCode}
                />
                <TextField
                  label="Booking code (if visible)"
                  value={bookingCode}
                  onChangeText={setBookingCode}
                />
              </>
            )}
            <TextField
              label="Receiving notes"
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={1000}
              placeholder="Describe what was expected or physically found."
            />
          </Card>
          <DiscrepancyPhotoCapture value={photo} onChange={setPhoto} />
          <Button
            title="Log discrepancy"
            loading={workflow.saving}
            disabled={!valid}
            onPress={() => void submit()}
          />
        </>
      ) : workflow.loading ? (
        <SkeletonCard />
      ) : workflow.openItems.length ? (
        workflow.openItems.map((item) => (
          <Card key={item.id}>
            <AppText variant="headline" style={styles.title}>
              {item.bookingCode ?? item.trackingCode ?? 'Unmatched parcel'}
            </AppText>
            <AppText variant="subhead" tone="muted" style={styles.text}>
              {item.discrepancyType.replaceAll('_', ' ')}
            </AppText>
            <AppText variant="subhead" tone="subtle" style={styles.text}>
              {item.notes ?? 'No notes'}
            </AppText>
          </Card>
        ))
      ) : (
        <AppText variant="subhead" tone="subtle" style={styles.text}>
          No open discrepancies for this branch.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  flex: { flex: 1 },
  match: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, padding: mobileSpacing.sm },
  title: { ...mobileTextStyles.headline },
  text: { ...mobileTextStyles.subhead },
});
