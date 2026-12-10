import { ParcelInstructions } from '@mobile/components/courier';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import { Text } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { useBatchSignatures } from '../../hooks';
import { ReceiverSignatureDialog } from '../../dialogs';

export function BatchSignatureQueue({
  branchId,
  search,
  allowed,
}: {
  branchId?: string;
  search: string;
  allowed: boolean;
}) {
  const { theme } = useAppearance();
  const state = useBatchSignatures(branchId, search, allowed);
  return (
    <>
      <Text accessibilityRole="header" style={{ color: theme.colors.text, fontWeight: '600' }}>
        Multiple-parcel signatures
      </Text>
      {state.saved ? (
        <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.success }}>
          {state.saved}
        </Text>
      ) : null}
      {state.error ? (
        <Card>
          <AppText accessibilityRole="alert" variant="subhead" tone="danger">
            {state.error}
          </AppText>
          <Button title="Retry batch signatures" onPress={state.refresh} />
        </Card>
      ) : null}
      {!state.page && !state.error ? (
        <AppText variant="subhead" tone="muted">
          Loading batch requests…
        </AppText>
      ) : null}
      {state.page?.rows.length === 0 ? (
        <AppText variant="subhead" tone="muted">
          No matching batch signature requests.
        </AppText>
      ) : null}
      {state.page?.rows.map((row) => (
        <Card key={row.requestId}>
          <AppText variant="subhead" weight="600">
            {row.parcels[0]?.receiverName} · {row.parcels.length} parcels
          </AppText>
          <AppText variant="subhead" tone="muted">
            {row.workflow === 'office-pickup' ? 'Waiting for Pickup' : 'Receiver Cashier'} ·{' '}
            {row.telephone}
          </AppText>
          {row.parcels.map((parcel) => (
            <Card key={parcel.id}>
              <AppText variant="subhead" weight="600">
                {parcel.bookingCode}
              </AppText>
              <AppText variant="subhead" tone="muted">
                {parcel.parcelDetails}
              </AppText>
              <ParcelInstructions callSender={parcel.callSender} />
              <ParcelHandoverNoteAction
                parcelId={parcel.id}
                hasHandoverNote={parcel.hasHandoverNote}
                handoverNoteCritical={parcel.handoverNoteCritical}
              />
            </Card>
          ))}
          {row.signedAt ? (
            <AppText variant="subhead" tone="success">
              Signed · Awaiting confirmation
            </AppText>
          ) : (
            <Button
              title={`Sign for ${row.parcels.length} parcels`}
              onPress={() => state.select(row)}
            />
          )}
        </Card>
      ))}
      {state.hasPrevious ? (
        <Button title="First batch page" variant="secondary" onPress={() => state.changePage()} />
      ) : null}
      {state.page?.next ? (
        <Button
          title="Next batch page"
          variant="secondary"
          onPress={() => state.changePage(state.page?.next ?? undefined)}
        />
      ) : null}
      {state.selected ? (
        <ReceiverSignatureDialog
          key={state.selected.requestId}
          collector={state.selected.parcels[0]?.receiverName ?? 'Receiver'}
          trackingCode={`${state.selected.parcels.length} parcels`}
          pickup={{}}
          parcels={state.selected.parcels}
          busy={state.saving}
          error={state.saveError}
          onClose={state.close}
          onSave={(image) => void state.submit(image)}
        />
      ) : null}
    </>
  );
}
