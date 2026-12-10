import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  SkeletonCard,
  TextField,
} from '@mobile/components/ui/v2';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import {
  canCollectDoorstepAddress,
  canRecordCallCenterContact,
  canViewCallCenterFollowUp,
} from '@mobile/lib/permissions';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { CallOutcomeDialog } from '../../dialogs';
import { useAssignedCallOutcomes, useCallCenterFollowUp } from '../../hooks';
import type { CallCenterQueueMode } from '../../types';
import { AddressCollectionForm } from './address-collection-form';
import { AssignedCallList } from './assigned-call-list';
import { CallCenterQueueSwitch } from './call-center-queue-switch';

export function CallCenterFollowUpScreen() {
  const { session } = useAuth();
  const permissions = session.user?.permissions ?? [];
  const canRead = canViewCallCenterFollowUp(permissions);
  const canRecordCall = canRecordCallCenterContact(permissions);
  const canCollect = canCollectDoorstepAddress(permissions);
  const [mode, setMode] = useState<CallCenterQueueMode>(canRecordCall ? 'assigned' : 'addresses');
  const assigned = useAssignedCallOutcomes(canRecordCall && mode === 'assigned');
  const addresses = useCallCenterFollowUp(canCollect, mode === 'addresses');

  if (!canRead)
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to access call-center parcel follow-up."
        />
      </Screen>
    );

  return (
    <Screen>
      <PageHeader
        title="Call Center Follow-up"
        subtitle="Work parcels assigned to you and record the receiver's confirmed outcome."
      />
      <CallCenterQueueSwitch
        value={mode}
        showAssigned={canRecordCall}
        showAddresses={canCollect}
        onChange={(value) => {
          addresses.setSelected(null);
          assigned.closeOutcome();
          setMode(value);
        }}
      />
      {mode === 'assigned' ? (
        <AssignedCallList
          search={assigned.search}
          loading={assigned.loading}
          saving={assigned.saving}
          parcels={assigned.parcels}
          onSearchChange={assigned.setSearch}
          onSearch={assigned.submitSearch}
          onOpenOutcome={assigned.openOutcome}
          selectedIds={assigned.selectedIds}
          onToggleSelection={assigned.toggleSelection}
          onOpenBulk={assigned.openBulk}
          includeSavedOutcomes={assigned.includeSavedOutcomes}
          onIncludeSavedOutcomesChange={assigned.setIncludeSavedOutcomes}
          onResendArrival={(parcel) => void assigned.sendArrivalAgain(parcel)}
          onCallPhone={assigned.callPhone}
        />
      ) : addresses.selected ? (
        <AddressCollectionForm
          parcel={addresses.selected}
          saving={addresses.saving}
          canCollect={canCollect}
          onBack={() => addresses.setSelected(null)}
          onCall={() => void addresses.callReceiver(addresses.selected!)}
          onSave={addresses.saveAddress}
        />
      ) : (
        <>
          <View style={styles.searchRow}>
            <View style={styles.searchInput}>
              <TextField
                value={addresses.search}
                onChangeText={addresses.setSearch}
                placeholder="Booking, tracking or receiver"
              />
            </View>
            <Button title="Search" loading={addresses.loading} onPress={addresses.submitSearch} />
          </View>
          {addresses.loading ? (
            <SkeletonCard />
          ) : addresses.parcels.length ? (
            addresses.parcels.map((parcel) => (
              <Pressable key={parcel.id} onPress={() => addresses.setSelected(parcel)}>
                <Card>
                  <AppText variant="headline" style={styles.title}>
                    {parcel.bookingCode}
                  </AppText>
                  <ParcelHandoverNoteAction
                    parcelId={parcel.id}
                    hasHandoverNote={parcel.hasHandoverNote}
                    handoverNoteCritical={parcel.handoverNoteCritical}
                  />
                  <AppText variant="subhead" tone="muted" style={styles.text}>
                    {parcel.receiverName ?? '-'} · {parcel.receiverPhone ?? '-'}
                  </AppText>
                  <AppText variant="subhead" tone="subtle" style={styles.text}>
                    {parcel.parcelDetails}
                  </AppText>
                </Card>
              </Pressable>
            ))
          ) : (
            <AppText variant="subhead" tone="subtle" style={styles.text}>
              No home-delivery requests need address follow-up.
            </AppText>
          )}
        </>
      )}
      <CallOutcomeDialog
        parcel={assigned.selected}
        bulkRows={assigned.bulkRows}
        confirmedSimilar={assigned.confirmedSimilar}
        onConfirmSimilar={assigned.setConfirmedSimilar}
        mixedRouting={assigned.mixedRouting}
        outcome={assigned.outcome}
        callResult={assigned.callResult}
        responseNote={assigned.responseNote}
        arrivalAction={assigned.arrivalAction}
        onArrivalActionChange={assigned.setArrivalAction}
        canSave={assigned.canSave}
        canSetDisposition={assigned.canSetDisposition}
        onCallResultChange={assigned.setCallResult}
        onResponseNoteChange={assigned.setResponseNote}
        useSecondReceiver={assigned.useSecondReceiver}
        secondReceiverName={assigned.secondReceiverName}
        secondReceiverPhone={assigned.secondReceiverPhone}
        sendSms={assigned.sendSms}
        sendEmail={assigned.sendEmail}
        saving={assigned.saving}
        onOutcomeChange={assigned.setOutcome}
        onUseSecondReceiverChange={assigned.setUseSecondReceiver}
        onSecondReceiverNameChange={assigned.setSecondReceiverName}
        onSecondReceiverPhoneChange={assigned.setSecondReceiverPhone}
        onSendSmsChange={assigned.setSendSms}
        onSendEmailChange={assigned.setSendEmail}
        onCall={() => void assigned.callReceiver()}
        onClose={assigned.closeOutcome}
        onSave={() => void assigned.saveOutcome()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  searchInput: { flex: 1 },
  title: { ...mobileTextStyles.headline },
  text: { ...mobileTextStyles.subhead },
});
