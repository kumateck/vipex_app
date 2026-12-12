import { useState } from 'react';
import {
  AppText,
  Button,
  EmptyState,
  PageHeader,
  Screen,
  TextField,
} from '@mobile/components/ui/v2';
import {
  ReceiverDelegationPanel,
  useReceiverDelegation,
  DelegatedHandoverDialog,
} from '@mobile/features/operations/receiver-cashier';
import { MobileReceiverCashierBatchHandover } from '@mobile/features/operations/parcel-batch-handover';
import {
  AssignmentBulkBar,
  AssignmentCardActions,
  AssignStaffSheet,
  useCallCenterAssign,
} from '@mobile/features/call-center/assignment';
import { View } from 'react-native';
import { QueueParcelActions } from '@mobile/features/operations/queue-management';
import { ParcelCard } from '@mobile/components/courier';
import { useAuth } from '@mobile/providers/auth-provider';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useNoteQueue } from '../../hooks';
import type { NoteQueue } from '../../services';

const NO_PARCELS: never[] = [];

const queueDetails = {
  'call-center': {
    title: 'Call Center Assignment',
    permission: PermissionKeys.CanReadCallCenterAssignment,
  },
  'shelf-picker': {
    title: 'Shelf Picker Update',
    permission: PermissionKeys.CanReadShelfPickerUpdate,
  },
  'receiver-cashier-queue': {
    title: 'Receiver Cashier',
    permission: PermissionKeys.CanCreateReceiverPayments,
  },
} satisfies Record<NoteQueue, { title: string; permission: string }>;

export function ParcelNoteQueueScreen({ queue }: { queue: NoteQueue }) {
  const { session } = useAuth();
  const [batchOpen, setBatchOpen] = useState(false);
  const { permission, title } = queueDetails[queue];
  const allowed = Boolean(session.user?.permissions?.includes(permission));
  const state = useNoteQueue(queue, allowed);
  const parcels = state.result?.data ?? NO_PARCELS;
  const assign = useCallCenterAssign(parcels, state.refresh);
  const delegation = useReceiverDelegation(queue === 'receiver-cashier-queue' && allowed);
  const [delegatedParcel, setDelegatedParcel] = useState<string | null>(null);
  const assignment = delegation.data?.workingFor[0];
  const batchBranch =
    queue === 'receiver-cashier-queue'
      ? (session.user?.branch?.id ?? session.user?.branchId)
      : undefined;
  if (!allowed)
    return (
      <Screen>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="This parcel workflow requires permission."
        />
      </Screen>
    );
  if (batchOpen && batchBranch) {
    return (
      <Screen keyboardShouldPersistTaps="handled">
        <MobileReceiverCashierBatchHandover
          key={batchBranch}
          onClose={() => setBatchOpen(false)}
          onConfirmed={state.refresh}
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        title={title}
        subtitle={
          queue === 'call-center' && assign.canAssign
            ? 'Choose the staff member who calls each customer. Handover notes are on each parcel.'
            : 'Search parcels in this workflow and review their handover notes.'
        }
      />
      {queue === 'shelf-picker' ? (
        <>
          <AppText variant="subhead" tone="muted">
            {state.connected
              ? 'Live updates on'
              : 'Reconnecting. The list refreshes every 15 seconds.'}
          </AppText>
          <Button
            title={state.query.assignedToMe ? 'Show all parcels' : 'Show my assignments'}
            variant="secondary"
            onPress={state.toggleAssignedToMe}
          />
        </>
      ) : null}
      <ReceiverDelegationPanel delegation={delegation} />
      {batchBranch ? (
        <Button
          title="Hand over multiple parcels"
          variant="secondary"
          onPress={() => setBatchOpen(true)}
        />
      ) : null}
      <TextField
        accessibilityLabel="Parcel search"
        placeholder="Booking, tracking, name or phone"
        value={state.draft}
        onChangeText={state.setDraft}
        onSubmitEditing={state.search}
      />
      <Button title="Search" onPress={state.search} loading={state.loading} />
      {state.error ? (
        <AppText accessibilityRole="alert" variant="subhead" tone="danger">
          {state.error}
        </AppText>
      ) : null}
      {!state.loading && !state.error && state.result?.data.length === 0 ? (
        <AppText variant="subhead" tone="muted">
          No matching parcels.
        </AppText>
      ) : null}
      {queue === 'call-center' ? (
        <AssignmentBulkBar assign={assign} hasParcels={parcels.length > 0} />
      ) : null}
      {parcels.map((parcel) => (
        <ParcelCard key={parcel.id} parcel={parcel}>
          {queue === 'call-center' ? (
            <AssignmentCardActions parcel={parcel} assign={assign} />
          ) : null}
          {queue === 'receiver-cashier-queue' && assignment ? (
            <Button
              title={`Prepare for ${assignment.ownerName}`}
              variant="secondary"
              onPress={() => setDelegatedParcel(parcel.id)}
            />
          ) : null}
          {queue === 'shelf-picker' ? (
            <>
              {parcel.pickerStaffId ? (
                <AppText variant="subhead">
                  {parcel.pickerStaffId === (session.user?.id ?? session.user?.sub)
                    ? 'Assigned to you'
                    : `Shelf picker · ${parcel.pickerStaffName ?? 'Assigned'}`}
                </AppText>
              ) : null}
              <QueueParcelActions
                parcelId={parcel.id}
                expectedPickerStaffId={parcel.pickerStaffId ?? null}
                onSaved={state.refresh}
              />
            </>
          ) : null}
        </ParcelCard>
      ))}
      {queue === 'call-center' && assign.sheet.targets.length ? (
        <AssignStaffSheet {...assign.sheet} />
      ) : null}
      {delegatedParcel && assignment ? (
        <DelegatedHandoverDialog
          key={delegatedParcel}
          parcelId={delegatedParcel}
          delegationId={assignment.id}
          ownerName={assignment.ownerName}
          onClose={() => setDelegatedParcel(null)}
          onSaved={() => {
            setDelegatedParcel(null);
            state.refresh();
            void delegation.refresh();
          }}
        />
      ) : null}
      {state.query.page > 1 || state.result?.meta.hasNextPage ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            title="Previous"
            variant="secondary"
            disabled={state.loading || state.query.page <= 1}
            onPress={() => state.changePage(state.query.page - 1)}
          />
          <Button
            title="Next"
            variant="secondary"
            disabled={state.loading || !state.result?.meta.hasNextPage}
            onPress={() => state.changePage(state.query.page + 1)}
          />
        </View>
      ) : null}
    </Screen>
  );
}
