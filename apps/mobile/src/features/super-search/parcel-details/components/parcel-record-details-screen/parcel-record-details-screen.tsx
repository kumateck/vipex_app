import { QueueParcelActions } from '@mobile/features/operations/queue-management';
import { canEditSecondReceiver } from '@/shared/shipments/second-receiver';
import { ParcelInstructions } from '@mobile/components/courier';
import { ParcelOfficeEditor } from '@mobile/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { ParcelInformationEditAction } from '@mobile/features/super-search/parcel-information-editor';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from '@mobile/navigation/router-compat';
import { AppScreen } from '@mobile/components/screen';
import { AppCard, MobileNoAccess } from '@/components/ui/mobile';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useAuth } from '@mobile/providers/auth-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { canViewParcelSearch } from '@mobile/lib/permissions';
import { useParcelHistory, useParcelRecordDetails } from '../../hooks';
import { ParcelReturnActions } from '../parcel-return-actions';
import { ParcelStickerReprint } from '../parcel-sticker-reprint';
import { ParcelStatus } from '@mobile/constants/parcel-status';
import { ParcelDetailsHeader } from '../parcel-details-header';
import { ParcelDetailTabs, type ParcelDetailTab } from '../parcel-detail-tabs';
import { ParcelTabContent } from './parcel-tab-content';

export function ParcelRecordDetailsScreen() {
  const { theme } = useAppearance();
  const { session, withAuth } = useAuth();
  const companyId = session.user?.company?.id ?? session.user?.companyId;
  const branchId = session.user?.branch?.id ?? session.user?.branchId;
  const canView = canViewParcelSearch(session.user?.permissions);
  const { parcelId, bookingCode } = useLocalSearchParams<{
    parcelId: string;
    bookingCode?: string;
  }>();
  const [tab, setTab] = useState<ParcelDetailTab>('overview');
  const { loading, details, row, relatedRows, loadError, load, hasCanonicalDetails } =
    useParcelRecordDetails({
      parcelId: canView ? parcelId : undefined,
      companyId,
      withAuth,
    });
  const history = useParcelHistory({ parcelId: canView ? parcelId : undefined, withAuth });
  const branchNameById = useMemo(() => {
    const names = new Map<string, string>();
    for (const entry of relatedRows) {
      if (entry.sourceId && entry.sourceName) names.set(entry.sourceId, entry.sourceName);
      if (entry.destinationId && entry.destinationName) {
        names.set(entry.destinationId, entry.destinationName);
      }
    }
    return names;
  }, [relatedRows]);

  if (!canView) {
    return (
      <AppScreen scrollable={false}>
        <MobileNoAccess message="You do not have permission to view parcel records." />
      </AppScreen>
    );
  }

  if (loading) {
    return (
      <AppScreen>
        <ParcelDetailsHeader bookingCode={bookingCode} />
        <AppCard>
          <View style={styles.loadingRow}>
            <ActivityIndicator />
            <Text style={{ color: theme.colors.textSubtle }}>Loading record details...</Text>
          </View>
        </AppCard>
      </AppScreen>
    );
  }

  if (!details) {
    return (
      <AppScreen>
        <ParcelDetailsHeader bookingCode={bookingCode} />
        <Text style={[styles.empty, { color: theme.colors.textSubtle }]}>
          {loadError ? `Unable to load details: ${loadError}` : 'Record not found.'}
        </Text>
      </AppScreen>
    );
  }

  return (
    <AppScreen
      refreshing={loading}
      onRefresh={() => {
        void load();
        void history.reload();
      }}
    >
      <ParcelDetailsHeader bookingCode={bookingCode ?? row?.bookingCode} />
      <ParcelInstructions
        callSender={details.parcel.callSender ?? row?.callSender}
        homeDeliveryRequested={details.parcel.homeDeliveryRequested ?? row?.homeDeliveryRequested}
      />
      {hasCanonicalDetails ? (
        <ParcelReturnActions
          parcel={details.parcel}
          onSaved={() => {
            void load();
            void history.reload();
          }}
        />
      ) : null}
      {hasCanonicalDetails &&
      details.summary &&
      !details.parcel.isDeleted &&
      details.parcel.status !== ParcelStatus.CANCELLED &&
      (branchId === details.parcel.sourceId || branchId === details.parcel.destinationId) ? (
        <ParcelStickerReprint parcel={details.parcel} summary={details.summary} />
      ) : null}
      {hasCanonicalDetails ? (
        <ParcelInformationEditAction
          key={details.parcel.id}
          details={details}
          row={row}
          onSaved={() => {
            void load();
            void history.reload();
          }}
        />
      ) : null}
      {!details.parcel.isDeleted ? (
        <ParcelHandoverNoteAction
          parcelId={details.parcel.id}
          hasHandoverNote={details.parcel.hasHandoverNote}
          handoverNoteCritical={details.parcel.handoverNoteCritical}
          allowEdit={
            details.parcel.handoverNoteEditable &&
            (branchId === details.parcel.sourceId || branchId === details.parcel.destinationId)
          }
          onSaved={() => {
            void load();
            void history.reload();
          }}
        />
      ) : null}
      {hasCanonicalDetails &&
      !details.parcel.isDeleted &&
      branchId === details.parcel.destinationId &&
      canEditSecondReceiver(details.parcel.status) ? (
        <QueueParcelActions
          parcelId={details.parcel.id}
          receiverOnly
          onSaved={() => {
            void load();
            void history.reload();
          }}
        />
      ) : null}
      {tab === 'overview' ? (
        <ParcelOfficeEditor
          key={`${details.parcel.id}:${details.parcel.pickupLocationId}:${details.parcel.recordedReceivingOfficeId ?? details.parcel.receivingOfficeId}`}
          parcel={details.parcel}
          onSaved={() => {
            void load();
            void history.reload();
          }}
        />
      ) : null}
      <ParcelDetailTabs value={tab} onChange={setTab} historyCount={history.events.length} />
      <ParcelTabContent
        tab={tab}
        details={details}
        row={row}
        relatedRows={relatedRows}
        branchNameById={branchNameById}
        history={history}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  empty: { ...mobileTextStyles.subhead, textAlign: 'center', marginTop: mobileSpacing.sm },
});
