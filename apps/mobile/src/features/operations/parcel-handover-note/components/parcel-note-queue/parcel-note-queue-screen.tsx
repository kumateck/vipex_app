import { useState } from 'react';
import {
  ReceiverDelegationPanel,
  useReceiverDelegation,
  DelegatedHandoverDialog,
} from '@mobile/features/operations/receiver-cashier';
import { MobileReceiverCashierBatchHandover } from '@mobile/features/operations/parcel-batch-handover';
import { Text, View } from 'react-native';
import { AppButton, AppInput, AppPageHeader, MobileNoAccess } from '@mobile/components/ui/mobile';
import { AppScreen } from '@mobile/components/screen';
import { QueueParcelActions } from '@mobile/features/operations/queue-management';
import { ParcelCard } from '@mobile/components/courier';
import { useAuth } from '@mobile/providers/auth-provider';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useNoteQueue } from '../../hooks';
import type { NoteQueue } from '../../services';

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
  const { theme } = useAppearance();
  const { permission, title } = queueDetails[queue];
  const allowed = Boolean(session.user?.permissions?.includes(permission));
  const state = useNoteQueue(queue, allowed);
  const delegation = useReceiverDelegation(queue === 'receiver-cashier-queue' && allowed);
  const [delegatedParcel, setDelegatedParcel] = useState<string | null>(null);
  const assignment = delegation.data?.workingFor[0];
  const batchBranch =
    queue === 'receiver-cashier-queue'
      ? (session.user?.branch?.id ?? session.user?.branchId)
      : undefined;
  if (!allowed)
    return (
      <AppScreen>
        <MobileNoAccess message="This parcel workflow requires permission." />
      </AppScreen>
    );
  if (batchOpen && batchBranch) {
    return (
      <AppScreen keyboardShouldPersistTaps="handled">
        <MobileReceiverCashierBatchHandover
          key={batchBranch}
          onClose={() => setBatchOpen(false)}
          onConfirmed={state.refresh}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <AppPageHeader
        title={title}
        subtitle="Search parcels in this workflow and review their handover notes."
      />
      {queue === 'shelf-picker' ? (
        <>
          <Text style={{ color: theme.colors.textMuted }}>
            {state.connected
              ? 'Live updates on'
              : 'Reconnecting. The list refreshes every 15 seconds.'}
          </Text>
          <AppButton
            title={state.query.assignedToMe ? 'Show all parcels' : 'Show my assignments'}
            variant="secondary"
            onPress={state.toggleAssignedToMe}
          />
        </>
      ) : null}
      <ReceiverDelegationPanel delegation={delegation} />
      {batchBranch ? (
        <AppButton
          title="Hand over multiple parcels"
          variant="secondary"
          onPress={() => setBatchOpen(true)}
        />
      ) : null}
      <AppInput
        accessibilityLabel="Parcel search"
        placeholder="Booking, tracking, name or phone"
        value={state.draft}
        onChangeText={state.setDraft}
        onSubmitEditing={state.search}
      />
      <AppButton title="Search" onPress={state.search} loading={state.loading} />
      {state.error ? (
        <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {state.error}
        </Text>
      ) : null}
      {!state.loading && !state.error && state.result?.data.length === 0 ? (
        <Text style={{ color: theme.colors.textMuted }}>No matching parcels.</Text>
      ) : null}
      {state.result?.data.map((parcel) => (
        <ParcelCard key={parcel.id} parcel={parcel}>
          {queue === 'receiver-cashier-queue' && assignment ? (
            <AppButton
              title={`Prepare for ${assignment.ownerName}`}
              variant="secondary"
              onPress={() => setDelegatedParcel(parcel.id)}
            />
          ) : null}
          {queue === 'shelf-picker' ? (
            <>
              {parcel.pickerStaffId ? (
                <Text style={{ color: theme.colors.text }}>
                  {parcel.pickerStaffId === (session.user?.id ?? session.user?.sub)
                    ? 'Assigned to you'
                    : `Shelf picker · ${parcel.pickerStaffName ?? 'Assigned'}`}
                </Text>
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
          <AppButton
            title="Previous"
            variant="secondary"
            disabled={state.loading || state.query.page <= 1}
            onPress={() => state.changePage(state.query.page - 1)}
          />
          <AppButton
            title="Next"
            variant="secondary"
            disabled={state.loading || !state.result?.meta.hasNextPage}
            onPress={() => state.changePage(state.query.page + 1)}
          />
        </View>
      ) : null}
    </AppScreen>
  );
}
